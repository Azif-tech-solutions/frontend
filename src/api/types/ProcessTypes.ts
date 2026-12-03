//process types

import { Paged } from "../config";

/** Commisions guides */

export interface ListCommisionsGuideRulesandRatesResponse {
  data: {
    id: string;
    role: string;
    percentageRate: number;
    description: string;
  }[];
}

export interface Create_UpdateCommisionsGuideRulesandRatesCredentials {
  role: string;
  percentageRate: number;
  description: string;
}

export interface Create_UpdateCommisionsGuideRulesandRatesResponse {
  data: {
    id: string;
    role: string;
    percentageRate: number;
    description: string;
  };
}