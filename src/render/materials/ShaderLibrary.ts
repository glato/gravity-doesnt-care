/**
 * ShaderLibrary - Repository for custom shaders
 */

import { ShaderMaterial, Scene, Color3 } from '@babylonjs/core';
import { Effect } from '@babylonjs/core/Materials/effect';

export class ShaderLibrary {
  /**
   * Create sun glow shader material
   */
  static createSunGlowMaterial(
    name: string,
    scene: Scene,
    sunColor: Color3,
    intensity = 2.0
  ): ShaderMaterial {
    // Register shader if not already registered
    if (!Effect.ShadersStore['sunGlowVertexShader']) {
      Effect.ShadersStore['sunGlowVertexShader'] = `
        precision highp float;
        attribute vec3 position;
        attribute vec3 normal;
        uniform mat4 worldViewProjection;
        uniform mat4 world;
        uniform vec3 cameraPosition;
        varying vec3 vPositionW;
        varying vec3 vNormalW;
        varying vec3 vViewDirection;
        
        void main(void) {
            vec4 outPosition = worldViewProjection * vec4(position, 1.0);
            gl_Position = outPosition;
            vPositionW = vec3(world * vec4(position, 1.0));
            vNormalW = normalize(vec3(world * vec4(normal, 0.0)));
            vViewDirection = normalize(cameraPosition - vPositionW);
        }
      `;

      Effect.ShadersStore['sunGlowFragmentShader'] = `
        precision highp float;
        varying vec3 vPositionW;
        varying vec3 vNormalW;
        varying vec3 vViewDirection;
        uniform vec3 sunColor;
        uniform float glowIntensity;
        
        void main(void) {
            float fresnel = pow(1.0 - abs(dot(vViewDirection, vNormalW)), 3.0);
            vec3 color = sunColor * glowIntensity;
            color += sunColor * fresnel * 2.0;
            gl_FragColor = vec4(color, 1.0);
        }
      `;
    }

    const shaderMaterial = new ShaderMaterial(
      name,
      scene,
      {
        vertex: 'sunGlow',
        fragment: 'sunGlow',
      },
      {
        attributes: ['position', 'normal'],
        uniforms: [
          'worldViewProjection',
          'world',
          'cameraPosition',
          'sunColor',
          'glowIntensity',
        ],
      }
    );

    shaderMaterial.setColor3('sunColor', sunColor);
    shaderMaterial.setFloat('glowIntensity', intensity);
    shaderMaterial.backFaceCulling = false;

    return shaderMaterial;
  }

  /**
   * Create atmosphere shader material
   */
  static createAtmosphereMaterial(
    name: string,
    scene: Scene,
    atmosphereColor: Color3,
    thickness = 1.0
  ): ShaderMaterial {
    // Register shader if not already registered
    if (!Effect.ShadersStore['atmosphereVertexShader']) {
      Effect.ShadersStore['atmosphereVertexShader'] = `
        precision highp float;
        attribute vec3 position;
        attribute vec3 normal;
        uniform mat4 worldViewProjection;
        uniform mat4 world;
        uniform vec3 cameraPosition;
        varying vec3 vPositionW;
        varying vec3 vNormalW;
        varying vec3 vViewDirection;
        
        void main(void) {
            vec4 outPosition = worldViewProjection * vec4(position, 1.0);
            gl_Position = outPosition;
            vPositionW = vec3(world * vec4(position, 1.0));
            vNormalW = normalize(vec3(world * vec4(normal, 0.0)));
            vViewDirection = normalize(cameraPosition - vPositionW);
        }
      `;

      Effect.ShadersStore['atmosphereFragmentShader'] = `
        precision highp float;
        varying vec3 vPositionW;
        varying vec3 vNormalW;
        varying vec3 vViewDirection;
        uniform vec3 atmosphereColor;
        uniform float atmosphereThickness;
        
        void main(void) {
            float fresnel = pow(1.0 - abs(dot(vViewDirection, vNormalW)), 2.5);
            vec3 color = atmosphereColor * fresnel * atmosphereThickness;
            float alpha = fresnel * 0.6;
            gl_FragColor = vec4(color, alpha);
        }
      `;
    }

    const shaderMaterial = new ShaderMaterial(
      name,
      scene,
      {
        vertex: 'atmosphere',
        fragment: 'atmosphere',
      },
      {
        attributes: ['position', 'normal'],
        uniforms: [
          'worldViewProjection',
          'world',
          'cameraPosition',
          'atmosphereColor',
          'atmosphereThickness',
        ],
      }
    );

    shaderMaterial.setColor3('atmosphereColor', atmosphereColor);
    shaderMaterial.setFloat('atmosphereThickness', thickness);
    shaderMaterial.backFaceCulling = false;
    shaderMaterial.alpha = 0.5;
    shaderMaterial.alphaMode = 2; // ALPHA_ADD

    return shaderMaterial;
  }
}

