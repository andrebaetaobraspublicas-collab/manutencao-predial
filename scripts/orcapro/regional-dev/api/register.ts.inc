// Appended to the staged OrçaPro controller after class decoration.
if (process.env.ORCAPRO_REGIONAL_DIR && process.env.ORCAPRO_REGIONAL_SOURCE) {
  require('./regional.cjs').install(
    OrcaproController,
    require('@nestjs/common'),
    { OrcaproAdmin },
    { CurrentUser },
    { dir: process.env.ORCAPRO_REGIONAL_DIR, source: process.env.ORCAPRO_REGIONAL_SOURCE },
  );
}
