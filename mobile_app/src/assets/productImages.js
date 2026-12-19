const PRODUCT_ASSET_MAP = {
  'products/purifier_wall_ro.jpg': require('./products/purifier_wall_ro.jpg'),
  'products/purifier_under_sink.jpg': require('./products/purifier_under_sink.jpg'),
  'products/purifier_commercial.jpg': require('./products/purifier_commercial.jpg'),
  'products/dispenser_standing.jpg': require('./products/dispenser_standing.jpg'),
  'products/dispenser_tabletop.jpg': require('./products/dispenser_tabletop.jpg'),
  'products/pump_booster.jpg': require('./products/pump_booster.jpg'),
  'products/pump_high_pressure.jpg': require('./products/pump_high_pressure.jpg'),
  'products/filter_sediment_carbon.jpg': require('./products/filter_sediment_carbon.jpg'),
  'products/filter_ro_membrane.jpg': require('./products/filter_ro_membrane.jpg'),
  'products/filter_alkaline_mineral.jpg': require('./products/filter_alkaline_mineral.jpg'),
  'products/spare_tank_smps.jpg': require('./products/spare_tank_smps.jpg'),
  'products/spare_faucet_fittings.jpg': require('./products/spare_faucet_fittings.jpg'),
};

export function resolveProductImageSource(imageUrl) {
  const trimmed = String(imageUrl || '').trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return { uri: trimmed };
  }
  const normalized = trimmed.replace(/^assets\//, '');
  if (PRODUCT_ASSET_MAP[normalized]) {
    return PRODUCT_ASSET_MAP[normalized];
  }
  return PRODUCT_ASSET_MAP['products/purifier_wall_ro.jpg'];
}
