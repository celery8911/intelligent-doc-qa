## ADDED Requirements

### Requirement: User can configure embedding provider settings
The system SHALL allow users to configure their own OpenAI API key, endpoint, and model for document embedding operations.

#### Scenario: User configures embedding API key
- **WHEN** user enters a valid OpenAI API key in the embedding configuration section
- **THEN** system validates the key by making a test embedding call
- **THEN** system encrypts and stores the key in the database
- **THEN** system displays success message

#### Scenario: User configures custom embedding endpoint
- **WHEN** user enters a custom API endpoint URL
- **THEN** system validates the URL format
- **THEN** system stores the endpoint for future embedding operations

#### Scenario: User selects embedding model
- **WHEN** user selects an embedding model from available options
- **THEN** system stores the model selection
- **THEN** system uses the selected model for subsequent document uploads

### Requirement: System validates embedding configuration on save
The system SHALL validate embedding API key and endpoint before saving configuration.

#### Scenario: Valid API key validation
- **WHEN** user saves embedding configuration with valid API key
- **THEN** system makes test embedding call to OpenAI API
- **THEN** system confirms key is valid and has embedding permissions
- **THEN** system saves configuration

#### Scenario: Invalid API key validation
- **WHEN** user saves embedding configuration with invalid API key
- **THEN** system makes test embedding call to OpenAI API
- **THEN** system detects authentication failure
- **THEN** system displays error message and prevents saving

#### Scenario: Invalid endpoint validation
- **WHEN** user enters malformed endpoint URL
- **THEN** system validates URL format
- **THEN** system displays error message for invalid URL

### Requirement: System uses user embedding key for document vectorization
The system SHALL use user-configured embedding API key when available for document upload operations.

#### Scenario: Document upload with user embedding key
- **WHEN** user uploads a document and has configured embedding API key
- **THEN** system uses user's API key for vectorization
- **THEN** system generates embeddings using user's configured model
- **THEN** system stores embeddings in vector database

#### Scenario: Document upload without user embedding key
- **WHEN** user uploads a document and has NOT configured embedding API key
- **THEN** system falls back to server-side API key from environment variables
- **THEN** system logs fallback usage for monitoring
- **THEN** system generates embeddings successfully

#### Scenario: Document upload with expired user key
- **WHEN** user uploads a document with expired/revoked API key
- **THEN** system detects authentication failure
- **THEN** system displays error message to user
- **THEN** system does NOT fall back to server key (user must fix their config)

### Requirement: System displays embedding configuration in UI
The system SHALL display embedding provider configuration section in the config page.

#### Scenario: User views embedding configuration
- **WHEN** user navigates to config page
- **THEN** system displays "Embedding Configuration" section below AI Orchestration
- **THEN** system shows current embedding provider settings
- **THEN** system masks API key (e.g., "sk-1****")

#### Scenario: User edits embedding configuration
- **WHEN** user modifies embedding settings
- **THEN** system marks configuration as dirty
- **THEN** system enables Save and Discard buttons
- **THEN** system shows unsaved changes indicator

#### Scenario: User discards embedding configuration changes
- **WHEN** user clicks Discard button after editing
- **THEN** system reverts to last saved configuration
- **THEN** system disables Save and Discard buttons
- **THEN** system removes unsaved changes indicator

### Requirement: System encrypts embedding API keys
The system SHALL encrypt embedding API keys using AES-256-GCM before storing in database.

#### Scenario: Embedding key encryption on save
- **WHEN** user saves embedding configuration with API key
- **THEN** system encrypts key using AES-256-GCM with ENCRYPTION_KEY
- **THEN** system generates random initialization vector (IV)
- **THEN** system stores encrypted key and IV in database

#### Scenario: Embedding key decryption on retrieval
- **WHEN** system needs to use embedding API key
- **THEN** system retrieves encrypted key and IV from database
- **THEN** system decrypts key using AES-256-GCM with ENCRYPTION_KEY
- **THEN** system uses decrypted key for API calls

### Requirement: System provides helpful UI guidance for embedding configuration
The system SHALL provide clear explanations and help text for embedding configuration.

#### Scenario: User sees embedding configuration help text
- **WHEN** user views embedding configuration section
- **THEN** system displays explanation: "Embedding is used for document vectorization during upload"
- **THEN** system shows tooltip explaining difference between embedding and chat providers
- **THEN** system indicates fallback behavior when no key configured

#### Scenario: User sees validation error messages
- **WHEN** embedding key validation fails
- **THEN** system displays specific error message (e.g., "Invalid API key", "Insufficient permissions")
- **THEN** system suggests corrective actions
