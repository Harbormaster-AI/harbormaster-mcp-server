# Harbormaster System-as-Code specification

Status: example-derived authoring resource, pending compiler-contract confirmation.
Source: banking-on-springboot40-system-as-code.yml (credentials excluded).
Suggested MCP URI: `harbormaster://specifications/system-as-code`

## Purpose

A System-as-Code declaration selects a domain model, a primary blueprint, feature selections and engineering configuration. Harbormaster materializes and verifies the resulting system. Do not confuse this document with the domain model or a generated application's configuration file.

## Root structure

The observed root is a mapping containing `system`. All of the following keys are nested inside `system`.

| Key | Shape | Meaning |
|---|---|---|
| name | string | System display name |
| description | string | System intent |
| blueprint | mapping | Blueprint selection and features |
| model | mapping | Domain model selection |
| docker | mapping | Container registry configuration |
| git | mapping | Source repository configuration |
| options | mapping | Application, blueprint and infrastructure parameters |

Requiredness and omission behavior are not established by the example. Preserve exact key spelling, case, spaces and hyphens. Use YAML booleans for `inUse` and observed boolean options, integers for observed port values, and strings for names, versions and identifiers. Blank values in the source parse as null; do not silently replace them with empty strings.

## Blueprint and model selection

```yaml
system:
  name: Core Banking System - v1.0.0
  description: Core banking system on Spring Boot 4.0 using MySQL 8
  blueprint:
    name: Spring Boot 4.0
    features: aws,docker,terraform
  model:
    name: Banking
```

This is a selection fragment, not a proven complete executable declaration. `features` is a comma-separated scalar string in the source, not a YAML sequence. Use exact catalog names and supported feature identifiers. The model lookup name `Banking` differs from the metadata display name in Banking.yml. Do not infer lookup names from metadata or invent a version field. Discover current blueprint profiles, feature compatibility and model identifiers through available Harbormaster tools. The supplied example documents Spring Boot 4.0 only; never assume its options apply to another blueprint.

## Docker and Git

Both mappings are siblings of `options`, not children of it.

| Mapping | Key | Observed meaning / shape |
|---|---|---|
| docker | inUse | boolean enablement |
| docker | username | registry username |
| docker | password | registry credential |
| docker | orgName | registry organization/namespace |
| docker | repository | image repository |
| docker | tag | image tag, example latest |
| docker | host | registry host, example docker.io |
| git | inUse | boolean enablement |
| git | name | Git identity/name; exact semantics unconfirmed |
| git | host | Git host URL |
| git | repository | repository name |
| git | password | Git token, per source comment |
| git | tag | tag, example latest; exact semantics unconfirmed |

Source comments require provider accounts and a pre-created Git repository. Do not fabricate credentials, repositories or accounts. The source comment says the Git token is not stored; this is not an independently verified security guarantee. Never echo credentials in MCP responses, logs or resource examples. Obtain credentials through a confirmed secure mechanism; environment-variable interpolation in this YAML is not established.

## Options: application

Path: `system.options.application`.

| Key | Meaning / example |
|---|---|
| name | Application identifier, bankingBackend; source explicitly prohibits spaces, underscores and hyphens |
| description | Application description |
| author | Author name |
| email | Author email |
| companyName | Company name |
| version | Application version, 0.0.1 |
| package name | Package name, com.globalbank; key contains a literal space |

Do not normalize `package name` to `packageName` or `package-name`. Package applicability outside Spring Boot is unconfirmed.

## Options: Spring Boot 4.0

Path: `system.options.spring`.

| Key | Observed value or source-documented options |
|---|---|
| server-port | 8080 (integer) |
| entity-store-url | JDBC URL; source uses MySQL |
| database-username | root |
| database-password | null in example; sensitive |
| spring-profiles-active | null in example; accepted format unconfirmed |
| authentication-mode | form-login, jwt, oauth2, none |
| logging-type | logstash, gelf, ecs |
| enable-async | true in source but explicitly marked ignored |
| enable-entity-auditing | true (boolean) |
| enable-service-level-monitoring | true (boolean) |

`entity-store-type` is commented out and marked no longer permitted; omit it for Spring Boot 4.0 so the blueprint can determine the database driver. Do not treat `enable-async` as an effective feature. Observed values are examples, not defaults. Authentication mode `none` is not a production security recommendation.

## Options: infrastructure and observability

All sections below are nested under `system.options`. Their presence in the source does not establish compatibility with every blueprint or automatic deployment behavior.

### google

`inUse` (boolean), `userName`, `password`, `accessToken`, `project`, `region`, `zone` (strings). Source example region `us-central1`, zone `a`; source lists zones a,b,c,d,f. Confirm provider availability and blueprint-supported values before selecting a region or zone. Credentials are sensitive.

### aws

`inUse` (boolean), `accessKey`, `secretKey`, `vpc`, `region`, `ec2InstanceType`, `dbInstanceType`, `amiImageId`. Observed region `us-east-2`, instance types `t2.medium` and `db.t3.medium`; other listed fields are null except inUse. These are example settings, not recommended sizing or confirmed defaults. The exact accepted shape of `vpc` is unconfirmed.

### terraform

`inUse` (boolean), `dbUsername`, `dbPassword`, `dbEngine`, `dbVersion`, `dbPort`, `appPort`, `provider`. Source documents dbEngine values `mysql`, `mongo`, `postgres`; dbVersion blank applies vendor default. Observed dbPort 3306, appPort 8080, provider `aws`. Do not assume every engine works with every application blueprint. Keep credentials secure.

### kubernetes

`inUse` (boolean), `host`, `provider`, `serviceType`. Source documents provider values `aws`, `google`, `azure`, `rosa` (Red Hat OpenShift). Source comment instructs leaving provider blank and supplying host for an existing Kubernetes host. Observed serviceType `LoadBalancer`; other values unconfirmed.

### opentelemetry

`inUse` (boolean), `provider`, `consumerEndpoint`. Source documents providers `prometheus`, `datadog`, `sumologic`. Endpoint is blank in the example. Source instructs setting `spring.enable-service-level-monitoring: true` when using this section. Confirm endpoint protocol and provider-specific requirements.

### cicd (unconfirmed active support)

A commented-out section shows `platform` and lists codeship, circleci, jfrog.pipelines, jenkins, azure, aws, gitlab, bitbucket, github. Do not activate this section based on the comment alone. Confirm current blueprint support and exact accepted values.

## Feature and option coordination

The source selects aws,docker,terraform but also has google, kubernetes and opentelemetry options with inUse true. This does not establish precedence between feature selection and inUse flags. Do not infer that all these services are provisioned or enabled. Obtain the blueprint profile and clarify intended features before changing either mechanism. Check database engine, JDBC URL, ports and infrastructure configuration for consistency, accounting for intentional container port mappings.

## Authoring and validation workflow

1. Establish the system intent and discover the actual model and blueprint catalog entries.
2. Retrieve the selected blueprint's profile and example declaration. Use its option names, types, allowed values and feature support instead of copying Spring options into unrelated blueprints.
3. Populate system identity, selections and applicable configuration. Preserve existing unrelated settings when editing.
4. Ask for missing user-specific configuration rather than inventing credentials or deployment destinations. Never embed actual secrets in generated specification resources. Do not claim placeholder values or interpolation syntax will work without confirmation.
5. Check YAML syntax, duplicate keys, exact names, scalar versus sequence shape, port consistency, feature compatibility and security implications.
6. Use available Harbormaster validation and verification. Do not claim a system is generated, deployed or certified merely because YAML is syntactically valid. Obtain authorization before initiating external deployment or resource creation.

Examples of shapes inconsistent with the supplied file: top-level `blueprint` outside `system`, `features: [aws, docker]`, `options.docker` in place of `system.docker`, `packageName` in place of `package name`. These are authoring warnings, not tested compiler rejection cases.

## Unconfirmed contract details

Required fields and defaults; accepted feature identifiers and precedence; blueprint and model version selection; full parameter registry for each blueprint; secret injection; omitted versus null values; CI/CD support; provider-specific dependencies; Git name/tag semantics; validation API and error contract. Resolve these from authoritative Harbormaster parser/schema, blueprint profiles or confirmed examples before declaring a complete compiler specification.
