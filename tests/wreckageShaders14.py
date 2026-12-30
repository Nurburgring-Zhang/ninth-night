"""Compile and link the actual impact shaders with GLES3, no browser required."""
import json,subprocess
from mesa import context,validate,gl,S,ref

collect="""
import * as T from 'three'
import {impactCloud} from './src/impact.js'
const s=new T.Scene()
impactCloud(s,{solids:[]},1)
console.log(JSON.stringify(s.children.map(m=>({name:m.name,vertex:m.material.vertexShader,fragment:m.material.fragmentShader}))))
"""
programs=json.loads(subprocess.check_output(['node','--input-type=module','-e',collect]))
context(64,64)
for p in programs:
    program=gl.glCreateProgram()
    for kind,source,defines in (
        (0x8B31,p['vertex'],'''#define attribute in
#define varying out
uniform mat4 modelViewMatrix,projectionMatrix,viewMatrix;
uniform vec3 cameraPosition;
in vec3 position,normal;
in vec2 uv;
in mat4 instanceMatrix;'''),
        (0x8B30,p['fragment'],'''#define varying in
out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
uniform vec3 cameraPosition;''')):
        text='#version 300 es\nprecision highp float;\nprecision highp int;\n'+defines+'\n'+source
        shader=gl.glCreateShader(kind)
        gl.glShaderSource(shader,1,ref(S(text.encode())),None)
        gl.glCompileShader(shader)
        validate(shader,True)
        gl.glAttachShader(program,shader)
        gl.glDeleteShader(shader)
    gl.glLinkProgram(program)
    validate(program,False)
    gl.glDeleteProgram(program)
    print('PASS',p['name'] or 'impact shader')
assert len(programs)==11
