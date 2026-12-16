import { queryOptions } from "@tanstack/react-query";

import { listAssistantMessages } from "./assistant.functions";
import { getBilling } from "./billing.functions";
import { getProfile } from "./profile.functions";
import { getProperty, listProperties } from "./properties.functions";
import { listReports } from "./reports.functions";

export const propertiesQuery = queryOptions({
  queryKey: ["properties"],
  queryFn: () => listProperties(),
});

export const propertyQuery = (id: string) =>
  queryOptions({
    queryKey: ["properties", id],
    queryFn: () => getProperty({ data: { id } }),
  });

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: () => getProfile(),
});

export const reportsQuery = queryOptions({
  queryKey: ["reports"],
  queryFn: () => listReports(),
});

export const billingQuery = queryOptions({
  queryKey: ["billing"],
  queryFn: () => getBilling(),
});

export const assistantMessagesQuery = (propertyId: string) =>
  queryOptions({
    queryKey: ["assistant", propertyId],
    queryFn: () => listAssistantMessages({ data: { propertyId } }),
  });
