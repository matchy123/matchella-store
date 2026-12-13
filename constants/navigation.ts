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
            { name: 'Pajama Sets', href: '/products/collections/women/pajama-sets' },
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
    {
      id: 'accessories',
      name: 'Accessories',
      sections: [
        {
          id: 'accessories',
          name: 'Accessories',
          items: [
            { name: 'Bonnets', href: '/products/collections/accessories/bonnets' },
            { name: 'Scrunchies', href: '/products/collections/accessories/scrunchies' },
            { name: 'All Accessories', href: '/products/collections/accessories' },
          ],
        },
      ],
    },
  ],
  pages: [
    { name: 'Shop All', href: '/products' },
  ],
}
