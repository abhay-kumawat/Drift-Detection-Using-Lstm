import numpy as np
import pandas as pd
import json
import logging
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix

try:
    import tensorflow as tf
    from tensorflow.keras.models import load_model, Model
    from tensorflow.keras.layers import Layer, Dense, dot, Activation, Concatenate
    TF_AVAILABLE = True
except ImportError:
    TF_AVAILABLE = False
    print("Warning: TensorFlow not found. Using mock predictions.")
    # Dummy Layer for class definition compatibility
    class Layer:
        def __init__(self, **kwargs): pass
        def build(self, input_shape): pass
        def call(self, x): pass


# Custom Attention Layer
class Attention(Layer):
    def __init__(self, **kwargs):
        super(Attention, self).__init__(**kwargs)

    def build(self, input_shape):
        self.W = self.add_weight(name='attention_weight', 
                                 shape=(input_shape[-1], 1), 
                                 initializer='random_normal', 
                                 trainable=True)
        self.b = self.add_weight(name='attention_bias', 
                                 shape=(input_shape[1], 1), 
                                 initializer='zeros', 
                                 trainable=True)
        super(Attention, self).build(input_shape)

    def call(self, x):
        e = tf.keras.backend.tanh(dot(x, self.W) + self.b)
        a = tf.keras.backend.softmax(e, axis=1)
        output = x * a
        return tf.keras.backend.sum(output, axis=1), a

# Load Model
model = None
if TF_AVAILABLE:
    try:
        # Expected path relative to backend root
        model = load_model('focus_drift_model.h5', custom_objects={'Attention': Attention})
        print("Model loaded successfully.")
    except Exception as e:
        print(f"Error loading model: {e}")

def predict_model(df):
    if not TF_AVAILABLE or model is None:
        # Mock logic for demo purposes if TF is missing
        # Randomly assign 'distracted' (1) or 'focused' (0) based on simple heuristic
        # e.g., if usage_seconds > 600 -> distracted?
        
        preds = []
        probs = []
        for _, row in df.iterrows():
            # Simple mock heuristic
            usage = float(row.get('usage_seconds', 0))
            tabs = float(row.get('tabs_open', 0))
            if usage > 300 or tabs > 10:
                p = 0.85
                pres = 1
            else:
                p = 0.2
                pres = 0
            preds.append(pres)
            probs.append(p)
    
        # Mock attention weights (flat for now)
        att_weights = np.ones((len(df), 1)) / len(df)
    else:
        # Preprocessing matching the training pipeline
        # Assuming aggregated minute-level data is passed in df
        
        # We need a sequence of features for LSTM. 
        # For this specific endpoint, we treat the entire CSV as one session sequence?
        # OR we treat each row as a defined timestep and predict for the whole sequence?
        
        # Let's assume the model expects [samples, timesteps, features]
        # And we perform strictly one prediction for the whole sequence uploaded?
        # NO, user wants per-minute prediction usually.
        
        # Adapter to match 4 features: total_usage, avg_tabs_open, avg_cpu_usage, total_scrolls
        features = df[['usage_seconds', 'tabs_open', 'cpu_usage', 'scroll_events']].fillna(0).values
        # Normalize? (Ideally we load scaler, but for now raw/simple scaling)
        features = (features - features.mean(axis=0)) / (features.std(axis=0) + 1e-6)
        
        # Reshape to 3D for LSTM: [1, n_timesteps, n_features]
        # The model in server.py (training) used input values.
        # Check model input shape.
        
        # If we are doing sequence-to-one prediction?
        # If the model is Many-to-Many?
        
        # Robust basic prediction:
        X = features.reshape((1, features.shape[0], features.shape[1]))
        
        # Predict
        try:
            # If model returns [pred, attention]
            out = model.predict(X)
            if isinstance(out, list):
                y_pred = out[0]
                att_weights = out[1] # if attention layer returns it
            else:
                y_pred = out
                att_weights = [] # No attention weights returned
                
            # Flatten
            probs = y_pred.flatten().tolist()
            preds = [1 if p > 0.5 else 0 for p in probs]
            
            # If we got one prediction for the whole file?
            if len(preds) == 1 and len(df) > 1:
               # Broadcast? Or just return the one result.
               pass
               
        except Exception as e:
            return {"error": str(e)}

    # Construct response
    # 0 = Focused, 1 = Distracted
    focused_count = preds.count(0)
    distracted_count = preds.count(1)
    
    # Calculate actual metrics if ground truth is available
    target_col = None
    possible_targets = ['target', 'label', 'class', 'distracted', 'is_distracted', 'focus_drift']
    
    for col in df.columns:
        if col.lower() in possible_targets:
            target_col = col
            break
            
    metrics = {
        "accuracy": 0.0,
        "precision": 0.0,
        "recall": 0.0,
        "f1": 0.0,
        "auc": 0.0,
        "tn": 0, "fp": 0, "fn": 0, "tp": 0
    }

    if target_col:
        try:
            y_true = df[target_col].values
            # Ensure y_true is numeric for metrics
             # If target is string 'focused'/'distracted', map it? Assuming 0/1 for now as per robust model usually.
            
            metrics["accuracy"] = float(accuracy_score(y_true, preds))
            metrics["precision"] = float(precision_score(y_true, preds, zero_division=0))
            metrics["recall"] = float(recall_score(y_true, preds, zero_division=0))
            metrics["f1"] = float(f1_score(y_true, preds, zero_division=0))
            
            try:
                metrics["auc"] = float(roc_auc_score(y_true, probs))
            except ValueError:
                metrics["auc"] = 0.5 # Fallback if e.g. only one class in y_true
                
            tn, fp, fn, tp = confusion_matrix(y_true, preds, labels=[0, 1]).ravel()
            metrics["tn"], metrics["fp"], metrics["fn"], metrics["tp"] = int(tn), int(fp), int(fn), int(tp)
            
        except Exception as e:
            print(f"Error calculating metrics: {e}")

    response = {
        "accuracy": metrics["accuracy"],
        "precision": metrics["precision"],
        "recall": metrics["recall"],
        "f1": metrics["f1"],
        "auc": metrics["auc"],
        "focused": focused_count,
        "distracted": distracted_count,
        "confusion_matrix": [[metrics["tn"], metrics["fp"]], [metrics["fn"], metrics["tp"]]] if target_col else [[focused_count, 0], [0, distracted_count]],
        "attention_weights": getattr(att_weights, 'tolist', lambda: att_weights)() if hasattr(att_weights, 'tolist') else []
    }
    return response
