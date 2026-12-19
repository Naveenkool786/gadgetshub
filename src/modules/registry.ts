/**
 * Maps world modules (declared in WorldDefinition.modules) to their screens.
 * Each module is a lazily loaded chunk, so its code (and libraries such as
 * Three.js) only downloads when the player opens it. Adding a module for a
 * future world = one line here plus the world's `modules` entry.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface ModuleProps {
  worldId: string;
  moduleId: string;
  view?: string;
  itemId?: string;
}

export const MODULE_SCREENS: Record<string, LazyExoticComponent<ComponentType<ModuleProps>>> = {
  'playerhub:arena': lazy(() => import('../playerhub/ui/PlayerHubModule')),
};

export const moduleKey = (worldId: string, moduleId: string) => `${worldId}:${moduleId}`;
