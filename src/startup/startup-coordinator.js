/**
 * Coordinates the startup animation with essential host initialization.
 * Home is released only after both tasks have completed successfully.
 */
export async function coordinateStartup({ initialize, playAnimation }) {
  if (typeof initialize !== "function" || typeof playAnimation !== "function") {
    throw new TypeError("Startup requires initialize and playAnimation functions.");
  }

  const [initialization] = await Promise.all([initialize(), playAnimation()]);
  return initialization;
}
