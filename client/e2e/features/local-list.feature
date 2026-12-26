Feature: Keep a shopping list on this device

  Scenario: A checked item stays checked after reloading
    Given I have an empty shopping list
    When I add "Milk" to the list
    And I check off "Milk"
    And I reload the page
    Then "Milk" is still on the list and is checked
