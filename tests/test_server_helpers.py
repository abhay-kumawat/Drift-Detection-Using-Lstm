import pandas as pd
from backend.server import _make_feature_frame


def test_make_feature_frame_handles_missing_duration():
    # rows without duration/time_spent/seconds should produce zeros
    rows = [
        {'timestamp': '2025-01-01T00:00:05Z', 'tabs_open': 3, 'cpu_usage': 10, 'scroll_events': 2},
        {'timestamp': '2025-01-01T00:01:10Z', 'tabs_open': 2, 'cpu_usage': 5, 'scroll_events': 1}
    ]
    agg = _make_feature_frame(rows)
    assert 'total_usage' in agg.columns
    assert agg['total_usage'].sum() == 0
    assert 'avg_tabs_open' in agg.columns


def test_make_feature_frame_converts_strings():
    rows = [
        {'timestamp': '2025-01-01T00:00:05Z', 'duration': '12', 'tabs_open': '4', 'cpu_usage': '20', 'scroll_events': '3'},
        {'timestamp': '2025-01-01T00:01:05Z', 'duration': '8', 'tabs_open': '2', 'cpu_usage': '15', 'scroll_events': '1'},
    ]
    agg = _make_feature_frame(rows)
    assert agg['total_usage'].sum() == 20
    assert agg['total_scrolls'].sum() == 4
