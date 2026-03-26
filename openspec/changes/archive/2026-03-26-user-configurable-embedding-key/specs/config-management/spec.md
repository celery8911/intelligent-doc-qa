## ADDED Requirements

### Requirement: System stores embedding provider configuration
The system SHALL store embedding provider configuration including API key, endpoint, and model selection.

#### Scenario: Save embedding configuration
- **WHEN** user saves embedding provider settings
- **THEN** system stores embeddingApiBase, embeddingApiKey (encrypted), and embeddingModel in database
- **THEN** system associates configuration with current user/session
- **THEN** system returns success confirmation

#### Scenario: Retrieve embedding configuration
- **WHEN** system needs embedding configuration
- **THEN** system retrieves embeddingApiBase, embeddingApiKey (encrypted), and embeddingModel from database
- **THEN** system decrypts API key
- **THEN** system returns configuration object

#### Scenario: Update embedding configuration
- **WHEN** user updates existing embedding configuration
- **THEN** system validates new settings
- **THEN** system updates database record
- **THEN** system maintains encryption for API key

#### Scenario: Delete embedding configuration
- **WHEN** user clears embedding configuration
- **THEN** system sets embedding fields to NULL in database
- **THEN** system falls back to server-side key for future operations

### Requirement: Config API returns both chat and embedding settings
The system SHALL return both chat provider and embedding provider configuration in a single API response.

#### Scenario: Fetch complete configuration
- **WHEN** frontend requests current configuration
- **THEN** system returns chat provider settings (providerType, apiBase, apiKey, modelName)
- **THEN** system returns embedding provider settings (embeddingApiBase, embeddingApiKey, embeddingModel)
- **THEN** system masks both API keys in response

#### Scenario: Save complete configuration
- **WHEN** user saves configuration with both chat and embedding settings
- **THEN** system validates both configurations independently
- **THEN** system saves both in single database transaction
- **THEN** system returns updated configuration
