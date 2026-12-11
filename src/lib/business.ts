// lib/business.ts — business profile (category, tax id, margin, business day, report time)

export type BusinessCategoryChoice = { value: string; label: string };

export type BusinessProfile = {
  businessCategory: string;
  taxIdentifier: string;
  profitMarginPercent: string; // Decimal arrives as a string, e.g. "25.00"
  businessDayCloseTime: string; // "HH:MM:SS"
  reportDeliveryTime: string; // "HH:MM:SS"
};

export const BUSINESS_CATEGORIES_QUERY = `query BusinessCategories { businessCategories { value label } }`;

export const BUSINESS_PROFILE_QUERY = `
  query BusinessProfile {
    companySettings {
      id businessCategory taxIdentifier profitMarginPercent
      businessDayCloseTime reportDeliveryTime
    }
  }
`;

export const UPDATE_BUSINESS_PROFILE_MUTATION = `
  mutation UpdateBusinessProfile($input: UpdateCompanySettingsInput!) {
    updateCompanySettings(input: $input) {
      success
      settings {
        id businessCategory taxIdentifier profitMarginPercent
        businessDayCloseTime reportDeliveryTime
      }
      errors { message code field }
    }
  }
`;

/** "00:00:00" -> "00:00" for <input type="time">. */
export const toTimeInput = (v: string | null | undefined) => (v ?? "00:00").slice(0, 5);

/** "07:30" -> "07:30:00" for the API. */
export const fromTimeInput = (v: string) => (v.length === 5 ? `${v}:00` : v);
