// The catalog and administrative mutations use the same operation lock.
export { useExclusiveOperation as useCatalogOperation } from "./useExclusiveOperation";
