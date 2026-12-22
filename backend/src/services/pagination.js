// Découpe une liste en pages : { data, pagination }
export async function paginer(modele, filtre, { page, pageSize }, { sort, populate = [] } = {}) {
  const [data, totalItems] = await Promise.all([
    modele.find(filtre).sort(sort).skip((page - 1) * pageSize).limit(pageSize).populate(populate).lean(),
    modele.countDocuments(filtre),
  ]);
  return { data, pagination: { page, pageSize, totalItems, totalPages: Math.ceil(totalItems / pageSize) } };
}
