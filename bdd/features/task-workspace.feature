Feature: Reliable task editing
  Board members need to edit tasks without losing their current view.

  Scenario: Edit a filtered task and restore the same view after a reload
    Given I open a fresh FlowBoard
    When I filter by project "Growth OS" and search for "analytics"
    And I open the task "Create onboarding analytics"
    And I change the title to "Ship onboarding analytics" and status to "Review"
    And I save the task
    Then "Ship onboarding analytics" appears in the "Review" column
    And the project "Growth OS" and search "analytics" remain selected
    And the unrelated task "Polish empty states" is hidden
    When I reload the board
    Then "Ship onboarding analytics" appears in the "Review" column
    And the project "Growth OS" and search "analytics" remain selected
    And the task "Create onboarding analytics" is hidden

  Scenario: Prevent an invalid edit and allow cancellation
    Given I open a fresh FlowBoard
    When I open the task "Create onboarding analytics"
    And I enter a whitespace-only title
    Then the save action is disabled
    When I cancel the edit with Escape
    Then "Create onboarding analytics" is still visible
    And the edit dialog is closed

  Scenario: Recover from malformed saved data
    Given I open a fresh FlowBoard
    And the saved workspace contains malformed data
    When I reload the board
    Then a recovery message is visible
    And "Create onboarding analytics" is still visible
    When I filter by project "Growth OS" and search for "analytics"
    And I reload the board
    Then the project "Growth OS" and search "analytics" remain selected
