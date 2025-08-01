# Architecture

This document outlines the architecture of the Flowise application, with a focus on custom components.

## Node Architecture

Flowise uses a modular architecture where each node is a self-contained component. The application automatically discovers and loads all nodes from the `packages/components/nodes` directory at startup.

### Custom Nodes

Custom nodes are an extension of the base node architecture. To maintain a clean separation from the core nodes, all custom nodes for the Souls Packager application are stored in `packages/components/nodes/custom`.

Each custom node consists of two main files:

-   **`core.ts`**: Contains the node's primary logic and functionality.
-   **`<NodeName>.ts`**: Defines the node's properties, inputs, and outputs, and integrates it into the Flowise UI.

#### SoulsPackager Node

-   **Description**: A template for creating new custom nodes with specific functionality for the Souls Packager application.
-   **Location**: `packages/components/nodes/custom/SoulsPackager/`
-   **Category**: `Custom`
