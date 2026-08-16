// Atmosphere Fragment Shader  
precision highp float;

// Varying
varying vec3 vPositionW;
varying vec3 vNormalW;
varying vec3 vViewDirection;

// Uniforms
uniform vec3 atmosphereColor;
uniform float atmosphereThickness;

void main(void) {
    // Fresnel for atmospheric rim lighting
    float fresnel = pow(1.0 - abs(dot(vViewDirection, vNormalW)), 2.5);
    
    // Apply atmosphere color with fresnel
    vec3 color = atmosphereColor * fresnel * atmosphereThickness;
    float alpha = fresnel * 0.6;
    
    gl_FragColor = vec4(color, alpha);
}



