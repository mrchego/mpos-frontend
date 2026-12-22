export const RECIPES_QUERY = `
  query Recipes($search: String, $limit: Int, $offset: Int) {
    recipes(search: $search, limit: $limit, offset: $offset) {
      totalCount
      items {
        id productId productName price yieldQuantity costPerPortion portionsAvailable
        lines { rawMaterialId name unit quantity unitCost }
      }
    }
  }
`;

export const RECIPE_OPTIONS_QUERY = `
  query RecipeOptions {
    recipes(limit: 200) { items { productId } }
    products(isActive: true, limit: 200) { items { id name } }
    rawMaterials(isActive: true, limit: 200) { items { id name unit } }
  }
`;

export const CREATE_RECIPE = `
  mutation CreateRecipe($input: SaveRecipeInput!) {
    createRecipe(input: $input) { success errors { message field } }
  }
`;

export const UPDATE_RECIPE = `
  mutation UpdateRecipe($input: SaveRecipeInput!) {
    updateRecipe(input: $input) { success errors { message field } }
  }
`;

export const DELETE_RECIPE = `
  mutation DeleteRecipe($recipeId: ID!) {
    deleteRecipe(recipeId: $recipeId) { success errors { message field } }
  }
`;
