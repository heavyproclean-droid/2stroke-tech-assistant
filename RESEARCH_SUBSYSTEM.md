# Equipment Intelligence research subsystem

## Current integration

The research workspace is an offline, local-first extension of the existing 2-Stroke Tech Assistant. It stores research source records and structured claims in IndexedDB alongside equipment profiles, diagnostic sessions, service records, and technical references.

- `researchSources` stores source type, title, publisher, URL, publication date, access date, market, source location, rights notes, and research notes.
- `researchClaims` stores typed findings, equipment applicability, related parts/models, specification values, failure or market metrics, supporting source IDs, confidence, and review status.
- Draft claims stay in the research library. A verified claim requires a source and named reviewer. Only verified claims with matching make/model and applicable year/serial details are exposed to diagnostics; supported diagnostic reference types are specifications, manuals, and failure findings.
- A verified compression minimum can be used by the existing diagnostic scoring path when it is recorded with the `compression-minimum` key and PSI units.
- Backup format 2 includes the research stores. Format 1 backups remain restorable and receive empty research lists. IndexedDB upgrades from version 1 to version 2 by adding the stores without recreating existing records.

## Current limitations

The app still has no server, account system, research crawler, shared catalog, or cloud synchronization. Research entered in this version remains on the current browser/device and is transferable through the existing JSON backup. The review name is a recorded assertion, not authenticated identity. Market and failure metrics are stored as sourced observations, not calculated population estimates. Document files are not copied into the database; store a permitted link and locator.

## Recommended next phases

1. Add a server-side relational catalog and authenticated reviewer workflow for shared sources, claims, equipment variants, parts, fitments, components, and observations.
2. Add importer tools for permitted OEM and aftermarket catalogs, with deduplication, source lineage, and conflict review.
3. Publish versioned verified catalog snapshots for offline download and synchronize local shop records only with explicit account and backup behavior.
4. Expand model coverage and consumer demand research with documented sampling periods, geography, and source quality.
