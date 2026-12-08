# Harbormaster domain model specification

Status: example-derived authoring resource, pending compiler-contract confirmation.
Source: Banking.yml, model version 1.0.0.
Suggested MCP URI: `harbormaster://specifications/domain-model`

## Purpose

A domain model declares platform-independent business structure. It is not a database schema, REST API specification, or blueprint configuration. Preserve business terminology and let the selected blueprint determine platform-specific realization.

## Document structure

The observed YAML root is a mapping with `metadata`, `entities`, `enums`, and `valueObjects`. The latter three are sequences of named definitions. Use the exact spelling and casing of keys. The example does not establish which sections may be omitted or empty; preserve all four sections when authoring new models pending validation.

| Path | YAML shape | Meaning |
|---|---|---|
| metadata | mapping | Model identity and classification |
| entities | sequence | Business entities |
| enums | sequence | Named enumerated types |
| valueObjects | sequence | Named structured value types |

## Metadata

All observed metadata values are strings. Preserve version as a string.

| Key | Meaning | Observed example |
|---|---|---|
| name | Display name | Banking Industry Domain Model |
| version | Model version | 1.0.0 |
| industry | Industry classification | Banking |
| category | Category classification | Banking |
| description | Business scope | Core banking, payments, lending, cards, KYC and FX |
| type | Model classification | Industry |
| domain | Business domain | Banking |

`Industry` is the only observed metadata type; other accepted values and required metadata fields are unconfirmed. Do not infer that metadata.name is the catalog lookup identifier: the supplied system declaration uses `Banking`.

## Entities

Each observed entity has `name`, `description`, `data`, and `relations`. Names use PascalCase (including acronyms); data and relation names use lower camel case. These are observed conventions, not proven parser restrictions.

```yaml
entities:
  - name: Bank
    description: Licensed financial institution.
    data:
      - name: name
        type: String
    relations:
      - name: branches
        type: Branch
        multiplicity: OneToMany
  - name: Branch
    description: Physical banking location.
    data:
      - name: branchCode
        type: String
    relations:
      - name: bank
        type: Bank
        multiplicity: ManyToOne
```

`data` is a sequence of attribute mappings, each with `name` and `type`. `relations` is a sequence of relationship mappings, each with `name`, `type`, and `multiplicity`. Relation `type` references an entity by its exact name. Data `type` references a recognized scalar, enum, or value object. Do not use `attributes`, `fields`, `relationships`, `target`, or `cardinality` as substitutes for these keys.

### Data types

Observed scalar types: `String`, `Integer`, `Decimal`, `Date`. This is not an exhaustive compiler type registry. Do not assume Boolean, Long, DateTime, UUID, collections, or language-specific types are accepted without authoritative confirmation. Named types such as `Money`, `Address`, and `AccountStatus` are defined in the model, not inferred built-ins.

### Relationships

| multiplicity | Meaning from source entity to target |
|---|---|
| OneToOne | Single-to-single |
| OneToMany | Single-to-many |
| ManyToOne | Many-to-single |
| ManyToMany | Many-to-many |

The example uses reciprocal relationships, unpaired relationships, and multiple named relationships to the same target (e.g. sourceAccount and destinationAccount). Do not automatically add inverse relations or infer ownership, optionality, cascade, join columns, or foreign keys. Reciprocal multiplicities are not uniformly symmetric in the source; flag suspected semantic mismatches for review rather than silently correcting them. Multiplicity does not specify minimum cardinality.

## Enumerations

Use `enums`, not `enumerations`. Each definition has `name`, `description`, and `data`. Each member is a mapping with a `name`, not a bare string or numeric value.

```yaml
enums:
  - name: AccountStatus
    description: Lifecycle state of a deposit account.
    data:
      - name: Open
      - name: Frozen
      - name: Dormant
      - name: Closed
```

Reference the enum by name from entity data, e.g. `type: AccountStatus`. Preserve member casing. Numeric assignments, default members, and transition rules are not established.

## Value objects

Use `valueObjects` with exact casing. Each definition has `name`, `description`, and `data`, using the same name/type attribute shape as entities. The source shows both multi-attribute and single-attribute value objects.

```yaml
valueObjects:
  - name: Money
    description: Monetary amount paired with its currency.
    data:
      - name: amount
        type: Decimal
      - name: currency
        type: String
  - name: AccountNumber
    description: Bank-specific account identifier.
    data:
      - name: value
        type: String
```

Reference value objects from entity data, not entity relations. Do not assume a particular persistence mapping or validation implementation. Nested value objects are unconfirmed.

## Authoring and validation workflow

1. Establish business scope and metadata; identify entities, enum concepts, and value concepts.
2. Define meaningful attributes and named relationships using the observed structure.
3. Resolve every named data type and relationship target against the model or a confirmed scalar registry.
4. As conservative authoring checks, avoid duplicate YAML keys, duplicate type names across sections, duplicate member names within a type, and ambiguous attribute/relation names. These are recommended checks, not verified compiler rules.
5. Preserve existing names and unrelated definitions when editing. Review dependent references before renaming or deleting types.
6. Keep technology-specific options, credentials, persistence details and deployment settings out of the domain model.
7. Parse YAML and invoke available Harbormaster validation/verification before claiming acceptance. YAML syntax validity is not compiler validity.

Examples of unsupported authoring shapes: `attributes:`, `relations: [{target: Bank, cardinality: '*'}]`, `enums: [{name: Status, data: [Open, Closed]}]`. These differ from the observed contract; do not claim a specific compiler error without testing.

## Unconfirmed contract details

Required versus optional fields; empty sections; complete scalar registry; inheritance; identifiers and generated IDs; attribute constraints, nullability and defaults; operations and business events; relation ownership and inverse matching; nested value objects; naming restrictions; model lookup and version resolution. Do not invent keys for these capabilities. Obtain the actual model parser/schema or confirmed examples before expanding the supported authoring contract.
