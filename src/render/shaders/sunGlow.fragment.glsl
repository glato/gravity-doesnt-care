// Sun Glow Fragment Shader
precision highp float;

// Varying
varying vec3 vPositionW;
varying vec3 vNormalW;
varying vec3 vViewDirection;

// Uniforms
uniform vec3 sunColor;
uniform float glowIntensity;

void main(void) {
    // Fresnel effect for glow
    float fresnel = pow(1.0 - abs(dot(vViewDirection, vNormalW)), 3.0);
    
    // Base sun color with intensity
    vec3 color = sunColor * glowIntensity;
    
    // Add glow at edges
    color += sunColor * fresnel * 2.0;
    
    gl_FragColor = vec4(color, 1.0);
}



