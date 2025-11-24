export interface BrushSettings {
  size: number;
  color: string;
}

export interface GeneratedImage {
  id: string;
  url: string;
  timestamp: number;
}

export enum ToolType {
  BRUSH = 'brush',
  ERASER = 'eraser',
  MOVE = 'move',
}

export interface Point {
  x: number;
  y: number;
}