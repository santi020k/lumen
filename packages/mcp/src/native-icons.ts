import type { LumenNativeImplementationSnapshot } from './data.js'

/** Native controls can use system artwork. Only examples using the catalog need its extra product. */
export const nativeIconSetup = (implementation: LumenNativeImplementationSnapshot): string[] => {
  if (!implementation.examples.some(example => example.code.includes('LumenIcons'))) return []

  if (implementation.language === 'swift') {
    return [
      'For catalog icons, add .product(name: "LumenIcons", package: "lumen-swift") alongside LumenUI and import LumenIcons. SF Symbols need only LumenUI.'
    ]
  }

  if (implementation.language === 'kotlin') {
    return [
      'For catalog icons, add com.santi020k:lumen-compose-icons at the foundation version and import com.santi020k.lumen.LumenIcons. An app-provided ImageVector needs only the foundation.'
    ]
  }

  return []
}
