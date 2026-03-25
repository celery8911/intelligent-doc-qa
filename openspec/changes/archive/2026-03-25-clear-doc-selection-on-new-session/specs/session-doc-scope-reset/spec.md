## ADDED Requirements

### Requirement: Document selection resets on new session creation
When a user creates a new session, the system SHALL reset the document selection to the default state ("All documents") to provide a clean starting point for the new conversation.

#### Scenario: Creating new session clears document selection
- **WHEN** user has one or more specific documents selected
- **WHEN** user clicks "New Session" button
- **THEN** the system SHALL create a new session
- **THEN** the document selection SHALL be reset to "All documents" (empty selection array)
- **THEN** the document picker button SHALL display "All documents"

#### Scenario: New session starts with all documents scope
- **WHEN** user creates a new session
- **THEN** the new session SHALL have access to all documents in the knowledge base
- **THEN** queries in the new session SHALL search across all available documents

### Requirement: Document selection persists when switching between existing sessions
The system SHALL maintain the current document selection when users switch between existing sessions, only resetting when explicitly creating a new session.

#### Scenario: Switching to existing session preserves selection
- **WHEN** user has specific documents selected
- **WHEN** user clicks on an existing session in the session list
- **THEN** the document selection SHALL remain unchanged
- **THEN** the selected documents SHALL continue to be used for queries

#### Scenario: Returning to previous session maintains its context
- **WHEN** user switches from session A to session B
- **WHEN** user later switches back to session A
- **THEN** the document selection SHALL be the same as when user left session A
- **THEN** the conversation context SHALL be preserved

### Requirement: URL-based document selection is preserved
When a user navigates to the QA page with a document ID in the URL, the system SHALL maintain that document selection until the user explicitly creates a new session.

#### Scenario: Document from URL remains selected until new session
- **WHEN** user navigates to QA page with `?documentId=<id>` parameter
- **WHEN** the document is automatically selected
- **WHEN** user switches between existing sessions
- **THEN** the document selection SHALL remain active
- **WHEN** user creates a new session
- **THEN** the document selection SHALL be reset to "All documents"
