import { COLOR_SWATCHES } from '@/lib/colors';
import { ALL_SIZES } from '@/lib/sizes';

//FILTER AND SORT DATA
export const filterColors = Object.keys(COLOR_SWATCHES);
export const filterSizes = ALL_SIZES;
export const sortOptions = [{ label: "High to Low", value: "desc" }, { label: "Low to High", value: "asc" }];
