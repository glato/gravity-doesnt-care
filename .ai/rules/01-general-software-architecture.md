# Please take the following architectural rules into account during analysis, planning, and development

## Single Responsibility Principle (SRP)
Each architectural unit (module, service, layer, class, or method) has one clearly defined responsibility.

## Separation of Concerns
System responsibilities are separated into distinct units whose concerns do not overlap, ensuring conceptual clarity and maintainability.

## Modularity & Encapsulation
Systems are composed of well-defined units with explicit boundaries that hide internal details and can be reused or replaced independently.

## Loose Coupling & High Cohesion
Units should depend on each other as little as possible (loose coupling) while ensuring internal elements belong together semantically and functionally (high cohesion).

## Simplicity & Maintainability
Prefer simple, clear, and predictable solutions. Code should remain easy to understand, test, modify, and maintain over time without unnecessary complexity. Favor pragmatic solutions over over-engineering.

## Adherence to Existing Architecture
Follow the established architectural conventions and patterns of this codebase. Align new code with existing structures and avoid divergent approaches unless technically justified.

## Unit Tests
Plan and design your implementation so that it is as unit testable as possible and always try to cover existing and new functionality with unit tests.

## Logging
Always plan and consider implementing a useful and structured Logging layer for debug purposes and monitoring in production that can be easily completely switched on/off and differentiate between logging levels.

## Self-Review
Review your plans, suggestions, and code for technical quality according to the principles above.