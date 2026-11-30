import pytest

from app.services.markov_hmm import compute_markov_hmm_state


SCENARIOS = [
    (1.05, {"precipitation": 0.0}, False),
    (1.32, {"precipitation": 1.2}, False),
    (1.65, {"precipitation": 4.5}, True),
    (2.30, {"precipitation": 12.0}, True),
]


@pytest.mark.parametrize("traffic_mult,weather,is_rush", SCENARIOS)
def test_transition_matrix_rows_sum_to_one(traffic_mult, weather, is_rush):
    state = compute_markov_hmm_state(traffic_mult, weather, is_rush)
    matrix = state["transition_matrix"]

    assert len(matrix) == 3
    for row in matrix:
        assert len(row) == 3
        assert all(0.0 <= cell <= 1.0 for cell in row)
        assert sum(row) == pytest.approx(1.0, abs=1e-3)


@pytest.mark.parametrize("traffic_mult,weather,is_rush", SCENARIOS)
def test_stationary_distribution_sums_to_one(traffic_mult, weather, is_rush):
    state = compute_markov_hmm_state(traffic_mult, weather, is_rush)
    dist = state["stationary_distribution"]

    assert set(dist.keys()) == {"free_flow", "moderate", "congested"}
    assert all(0.0 <= prob <= 1.0 for prob in dist.values())
    assert sum(dist.values()) == pytest.approx(1.0, abs=1e-3)


@pytest.mark.parametrize("traffic_mult,weather,is_rush", SCENARIOS)
def test_hmm_risk_and_emissions_in_valid_bounds(traffic_mult, weather, is_rush):
    state = compute_markov_hmm_state(traffic_mult, weather, is_rush)
    risk = state["hidden_state_risk"]

    assert 0.0 <= risk <= 1.0
    assert state["joint_likelihood"] >= 0.0
    for row in state["emission_matrix"]:
        assert sum(row) == pytest.approx(1.0, abs=1e-3)
