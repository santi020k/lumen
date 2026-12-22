const migrationGuide = 'https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md'

/**
 * `lumen migrate` runs no source migration in Lumen 7. Explains, for a requested migration, which
 * earlier CLI still ships it, or how to upgrade when there is none.
 */
export const describeRetiredLumenMigration = (version: string | undefined): string => {
  if (version === 'v2' || version === 'v3' || version === 'v4') {
    return `The ${version} migration was removed in Lumen 6. Run it with the Lumen 5 CLI first: npx @santi020k/lumen@5 migrate ${version} --dry-run`
  }

  if (version === 'v5') {
    return 'The v5 migration was removed in Lumen 7. Run it with the Lumen 6 CLI first: npx @santi020k/lumen@6 migrate v5 --dry-run'
  }

  return `Lumen 6 and 7 have no general source migration. Upgrade every Lumen package together, then run lumen doctor and lumen audit-consumer . --version 7.0.0, and follow ${migrationGuide}. For React Native icons in Lumen 7, preview changes with lumen codemod react-native-icons --dry-run.`
}
