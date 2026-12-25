// الأقسام والحالات والموديلات
import { list } from '../../shared/db.js';

export async function loadCatalog() {
  const [categories, conditions, makes, rawModels] = await Promise.all(
    ['categories', 'conditions', 'vehicleMakes', 'vehicleModels'].map((n) => list(n)));
  const models = rawModels.map((m) => ({ ...m,
    name: `${makes.find((x) => x.id === m.makeId)?.name ?? ''} ${m.name}` }));
  return { categories, conditions, models };
}
