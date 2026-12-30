import { RequirementItem } from '../types/models';

export type AuthStackParamList = {
  Landing: undefined;
  Login: undefined;
  Register: undefined;
};

export type AppStackParamList = {
  MainTabs: undefined;
  CompaniesDirectory: { q?: string; category?: string } | undefined;
  CompanyProfile: { userId: string };
  PostRequirement: undefined;
  MyRequirements: undefined;
  ReceivedQuotations: undefined;
  SubmittedQuotations: undefined;
  SubmitQuotation: { requirement: RequirementItem };
  Products: undefined;
  Services: undefined;
  Tracking: undefined;
  Notifications: undefined;
  Profile: undefined;
  Settings: undefined;
  AdminUsers: undefined;
  AdminRequirements: undefined;
  AdminQuotations: undefined;
};
