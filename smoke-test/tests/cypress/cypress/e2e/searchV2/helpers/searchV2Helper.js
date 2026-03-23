import { hasOperationName } from "../../utils";
import { SearchBarV2Helper } from "./searchBarV2Helper";

export class SearchV2Helper {
  searchBarV2 = new SearchBarV2Helper();

  static ensureItIsSearchPage() {
    cy.url().should("include", "/search");
  }

  static ensureUrlIncludesText(text) {
    cy.url().should("include", text);
  }

  static ensureIsOnEntityProfilePage(entityUrn) {
    cy.url().should("include", `dataset/${entityUrn}`);
  }

  static ensureHasNoResults() {
    cy.contains("of 0 results");
  }

  static ensureHasResults() {
    cy.contains("of 0 results").should("not.exist");
    cy.contains(/of [0-9]+ results/);
  }

  static goToSearchPage(queryParams) {
    const urlParams = new URLSearchParams(queryParams);
    const url = `/search?${urlParams.toString()}`;
    cy.visit(url);
  }

  goToHomePage() {
    cy.visit("/");
    this.searchBarV2.waitForSearchBar();
  }

  static getSearchBarInterceptor(
    showSearchBarAutocompleteRedesign,
    searchBarApi,
  ) {
    return (req, res) => {
      if (hasOperationName(req, "appConfig")) {
        res.body.data.appConfig.featureFlags.showSearchBarAutocompleteRedesign =
          showSearchBarAutocompleteRedesign;
        res.body.data.appConfig.searchBarConfig.apiVariant = searchBarApi;
      }
    };
  }

  static ensureFilterAppliedOnSearchPage(name, value) {
    cy.clickOptionWithTestId(`filter-dropdown-${name}`);
    cy.getWithTestId(`filter-option-${value}`).should("be.checked");
  }
}
