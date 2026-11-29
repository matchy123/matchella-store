export const navigation = {
  categories: [
    {
      id: 'women',
      name: 'Women',
      sections: [
        {
          id: 'pajamas',
          name: 'Pajamas',
          items: [
            { name: 'Long Pajama Sets', href: '/products/collections/women/pajama-sets' },
            { name: 'Short Pajama Sets', href: '/products/collections/women/shorts-sets' },
            { name: 'All Women', href: '/products/collections/women' },
          ],
        },
      ],
    },
    {
      id: 'kids',
      name: 'Kids',
      sections: [
        {
          id: 'pajamas',
          name: 'Pajamas',
          items: [
            { name: 'Kids Pajama Sets', href: '/products/collections/kids/pajama-sets' },
            { name: 'All Kids', href: '/products/collections/kids' },
          ],
        },
      ],
    },
  ],
  pages: [
    { name: 'Shop All', href: '/products' },
  ],
}
