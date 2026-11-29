import { COLOR_SWATCHES } from '@/lib/colors';

//FILTER AND SORT DATA
export const filterColors = Object.keys(COLOR_SWATCHES);
export const filterSizes = ["XS", "S", "M", "L", "XL", "2-3Y", "4-5Y", "6-7Y", "8-9Y"];
export const sortOptions = [{ label: "High to Low", value: "desc" }, { label: "Low to High", value: "asc" }];
