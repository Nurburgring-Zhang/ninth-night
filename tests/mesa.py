"""Replay a Three.js WebGL2 capture on a headless EGL GLES3 pbuffer.

python tests/mesa.py /path/to/capture
python tests/mesa.py --self-test
"""
import ctypes as C
import json
import os
import re
import resource
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path

os.environ.setdefault('EGL_PLATFORM', 'surfaceless')
os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE', '1')
os.environ.setdefault('LP_NUM_THREADS', '3')
egl = C.CDLL('libEGL.so.1')
gl = C.CDLL('libGLESv2.so.2')
I, U, F, P, S = C.c_int, C.c_uint, C.c_float, C.c_void_p, C.c_char_p
ref = C.byref
for f in (egl.eglGetDisplay, egl.eglCreateContext, egl.eglCreatePbufferSurface):
    f.restype = P
gl.glGetString.restype = S
gl.glFenceSync.restype = P
gl.glGetUniformBlockIndex.restype = U


def require(ok, what):
    if not ok:
        raise RuntimeError(f'{what}: EGL error 0x{egl.eglGetError():04x}')


def context(w, h):
    d = P(egl.eglGetDisplay(0))
    require(d and egl.eglInitialize(d, None, None), 'initialize')
    require(egl.eglBindAPI(0x30A0), 'bind GLES')
    # PBUFFER_BIT, OPENGL_ES3_BIT, RGBA8, depth24, stencil8, no MSAA.
    opts = [0x3033, 1, 0x3040, 64, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3021, 8,
            0x3025, 24, 0x3026, 8, 0x3031, 0, 0x3038]
    cfg, n = P(), I()
    require(egl.eglChooseConfig(d, (I*len(opts))(*opts), ref(cfg), 1, ref(n)) and n.value, 'choose config')
    ctx = P(egl.eglCreateContext(d, cfg, None, (I*3)(0x3098, 3, 0x3038)))
    require(ctx, 'create context')
    surface = P(egl.eglCreatePbufferSurface(d, cfg, (I*5)(0x3057, w, 0x3056, h, 0x3038)))
    require(surface, 'create surface')
    require(egl.eglMakeCurrent(d, surface, surface, ctx), 'make current')
    print(gl.glGetString(0x1F02).decode(), gl.glGetString(0x1F01).decode(), w, h, flush=True)
    gl.glClear(0x4500)
    return d, surface, ctx


def validate(obj, shader):
    kind = 'Shader' if shader else 'Program'
    query = getattr(gl, 'glGet'+kind+'iv')
    ok = I()
    query(obj, 0x8B81 if shader else 0x8B82, ref(ok))
    if ok.value:
        return
    size = I()
    query(obj, 0x8B84, ref(size))
    log = C.create_string_buffer(max(1, size.value))
    getattr(gl, 'glGet'+kind+'InfoLog')(obj, size, None, log)
    raise RuntimeError(f'{kind} {obj}: {log.value.decode(errors="replace")}')


typed = dict(Int8Array=C.c_int8, Uint8Array=C.c_uint8, Uint8ClampedArray=C.c_uint8,
             Uint16Array=C.c_uint16, Int16Array=C.c_int16, Uint32Array=U, Int32Array=I,
             Float32Array=F, Float64Array=C.c_double, ArrayBuffer=C.c_uint8,
             DataView=C.c_uint8, Float16Array=C.c_uint16)
objects = {'Buffer', 'Framebuffer', 'Texture', 'Renderbuffer', 'Sampler', 'Query',
           'VertexArray', 'TransformFeedback'}
simple = set('''activeTexture attachShader beginQuery beginTransformFeedback bindBuffer
bindBufferBase bindFramebuffer bindRenderbuffer bindSampler bindTexture bindTransformFeedback
bindVertexArray blendEquation blendEquationSeparate blendFunc blendFuncSeparate blitFramebuffer
checkFramebufferStatus clear clearStencil colorMask compileShader copyTexImage2D copyTexSubImage2D
copyTexSubImage3D cullFace deleteProgram deleteShader deleteSync depthFunc depthMask detachShader
disable disableVertexAttribArray drawArrays drawArraysInstanced enable enableVertexAttribArray
endQuery endTransformFeedback finish flush framebufferRenderbuffer framebufferTexture2D
framebufferTextureLayer frontFace generateMipmap hint linkProgram pauseTransformFeedback
pixelStorei readBuffer renderbufferStorage renderbufferStorageMultisample resumeTransformFeedback
samplerParameteri scissor stencilFunc stencilFuncSeparate stencilMask stencilMaskSeparate stencilOp
stencilOpSeparate texParameteri texStorage2D texStorage3D uniformBlockBinding useProgram
vertexAttribDivisor viewport'''.split())
floating = {'blendColor': 0, 'clearColor': 0, 'clearDepth': 0, 'depthRange': 0,
            'lineWidth': 0, 'polygonOffset': 0, 'texParameterf': 2, 'samplerParameterf': 2,
            'vertexAttrib1f': 1, 'vertexAttrib2f': 1, 'vertexAttrib3f': 1, 'vertexAttrib4f': 1}
pointer = {'drawElements': 3, 'drawElementsInstanced': 3, 'drawRangeElements': 5,
           'vertexAttribPointer': 5, 'vertexAttribIPointer': 4}
vec = re.compile(r'uniform([1-4])(ui|i|f)(v?)$')
matrix = re.compile(r'uniformMatrix([2-4])(?:x([2-4]))?fv$')


class Replay:
    def __init__(self, folder, data):
        self.folder = folder
        self.w, self.h = data['width'], data['height']
        self.egl = context(self.w, self.h)
        self.ids = {None: 0}
        self.attrs = defaultdict(list)
        for program, name, index in data.get('locations', []):
            if index >= 0:
                self.attrs[program].append((name.encode(), index))
        self.count = Counter()
        self.bytes = 0
        self.unpack = {0x0CF5: 4}
        self.bound = 0

    def path(self, name):
        if Path(name).name != name:
            raise ValueError(name)
        return self.folder / name

    def resolve(self, x):
        if not isinstance(x, dict):
            return 0 if x is None else x
        if 'ref' in x:
            return self.ids[x['ref']]
        path = self.path(x['bin'])
        t = typed[x.get('type', 'Uint8Array')]
        size = path.stat().st_size
        if size % C.sizeof(t):
            raise ValueError(path)
        self.bytes += size
        array = (t*(size//C.sizeof(t)))()
        with path.open('rb') as f:
            if f.readinto(array) != size:
                raise EOFError(path)
        return array

    def pixels(self):
        # Read into a packed byte buffer regardless of prior capture state.
        slots = [0x0D05, 0x0D02, 0x0D03, 0x0D04, 0x88ED, 0x8CAA]
        old = [I() for _ in slots]
        for token, value in zip(slots, old):
            gl.glGetIntegerv(token, ref(value))
        for token, value in zip(slots[:4], (1, 0, 0, 0)):
            gl.glPixelStorei(token, value)
        gl.glBindBuffer(0x88EB, 0)
        gl.glBindFramebuffer(0x8CA8, 0)
        stride = self.w * 4
        buf = (C.c_uint8*(stride*self.h))()
        gl.glReadPixels(0, 0, self.w, self.h, 0x1908, 0x1401, buf)
        for token, value in zip(slots[:4], old):
            gl.glPixelStorei(token, value)
        gl.glBindBuffer(0x88EB, old[4])
        gl.glBindFramebuffer(0x8CA8, old[5])
        err = gl.glGetError()
        if err:
            raise RuntimeError(f'readPixels GL error 0x{err:04x}')
        view = memoryview(buf).cast('B')
        return b''.join(view[y*stride:(y+1)*stride] for y in reversed(range(self.h)))

    def save(self, name):
        raw = self.pixels()
        self.path(name+'.rgba').write_bytes(raw)
        print(name, len(raw), 'bytes, center RGBA', list(raw[(self.h//2*self.w+self.w//2)*4:][:4]),
              'peak MiB', resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024, flush=True)

    def upload(self, name, a, fn):
        n = 9 if name.endswith('2D') else 11 if 'Sub' in name else 10
        if len(a) not in (n, n+1):
            raise ValueError(f'{name} needs explicit dimensions, got {len(a)} arguments')
        v = a[n-1]
        if isinstance(v, int):
            fn(*a[:n-1], P(v))
            return
        fmt, typ = a[n-3:n-1]
        sizes = {0x1400:1, 0x1401:1, 0x1402:2, 0x1403:2, 0x1404:4, 0x1405:4, 0x1406:4, 0x140B:2}
        comps = {0x1902:1, 0x1903:1, 0x1906:1, 0x1907:3, 0x1908:4, 0x1909:1, 0x190A:2,
                 0x8227:2, 0x8228:2, 0x8D94:1, 0x8D98:3, 0x8D99:4}
        bpp = sizes[typ]*comps[fmt] if typ in sizes else {0x8033:2, 0x8034:2, 0x8363:2, 0x8DAD:8}.get(typ, 4)
        j = 3 if 'Sub' not in name else 4 if n == 9 else 5
        w, h = a[j:j+2]
        d = 1 if n == 9 else a[j+2]
        u = self.unpack
        align = u[0x0CF5]
        row = ((u.get(0x0CF2) or w)*bpp+align-1)//align*align
        image = (u.get(0x806E) or h)*row
        offset = (a[n] if len(a)>n else 0)*C.sizeof(v._type_)
        end = offset+(w+u.get(0x0CF4,0))*bpp+(h-1+u.get(0x0CF3,0))*row
        if n != 9:
            end += (d-1+u.get(0x806D,0))*image
        if end > C.sizeof(v) or offset < 0:
            raise ValueError(f'{name} requires {end} bytes, have {C.sizeof(v)}')
        fn(*a[:n-1], ref(v, offset))

    def call(self, name, args, out=None):
        if name in ("texStorage2D", "texStorage3D"): args[1]=int(args[1])
        self.count[name] += 1
        if name == 'snapshot':
            return self.save(args[0])
        if name == 'getError' or (name.startswith(('get', 'is')) and name not in ('getUniformLocation', 'getUniformBlockIndex')):
            return
        if name in ('readPixels', 'clientWaitSync', 'waitSync', 'commit'):
            return
        if name == 'pixelStorei' and args[0] in (37440, 37441, 37443):
            return
        a = [self.resolve(x) for x in args]
        suffix = name[0].upper()+name[1:]
        if name.startswith('create') and name[6:] in objects:
            obj = U()
            getattr(gl, 'glGen'+name[6:]+'s')(1, ref(obj))
            self.ids[out] = obj.value
            return
        if name.startswith('delete') and name[6:] in objects:
            getattr(gl, 'glDelete'+name[6:]+'s')(1, ref(U(a[0])))
            return
        if name in ('createProgram', 'createShader', 'fenceSync'):
            obj = getattr(gl, 'gl'+suffix)(*a)
            self.ids[out] = P(obj) if name == 'fenceSync' else obj
            return
        if name in ('getUniformLocation', 'getUniformBlockIndex'):
            self.ids[out] = getattr(gl, 'gl'+suffix)(a[0], a[1].encode())
            return
        if name == 'shaderSource':
            gl.glShaderSource(a[0], 1, ref(S(a[1].encode())), None)
            return
        if name == 'bindAttribLocation':
            gl.glBindAttribLocation(a[0], a[1], a[2].encode())
            return
        if name == 'linkProgram':
            for attr, index in self.attrs[args[0]['ref']]:
                gl.glBindAttribLocation(a[0], index, attr)
        if name == 'pixelStorei':
            self.unpack[a[0]] = a[1]
        if name in simple:
            getattr(gl, 'gl'+suffix)(*a)
            if name in ('compileShader', 'linkProgram'):
                validate(a[0], name == 'compileShader')
            return
        if name in floating:
            if name in ('clearDepth', 'depthRange'):
                suffix += 'f'
            i = floating[name]
            getattr(gl, 'gl'+suffix)(*a[:i], *map(F,a[i:]))
            return
        if name in pointer:
            i = pointer[name]
            a[i] = P(a[i])
            getattr(gl, 'gl'+suffix)(*a)
            return
        if name in ('bufferData', 'bufferSubData'):
            full = name == 'bufferData'
            v = a[1 if full else 2]
            if isinstance(v, int):
                gl.glBufferData(a[0], C.c_ssize_t(v), None, a[2])
                return
            offset = a[3] if len(a)>3 else 0
            n = (a[4] if len(a)>4 else 0) or len(v)-offset
            if n<0 or offset<0 or offset+n>len(v):
                raise ValueError('buffer range')
            size = C.c_ssize_t(n*C.sizeof(v._type_))
            src = ref(v,offset*C.sizeof(v._type_))
            if full:
                gl.glBufferData(a[0], size, src, a[2])
            else:
                gl.glBufferSubData(a[0], C.c_ssize_t(a[1]), size, src)
            return
        if name in ('texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D'):
            return self.upload(name, a, getattr(gl, 'gl'+suffix))
        if name in ('drawBuffers', 'invalidateFramebuffer', 'invalidateSubFramebuffer'):
            i = int(name!='drawBuffers')
            v = a[i]
            getattr(gl, 'gl'+suffix)(*a[:i], len(v), (U*len(v))(*v), *a[i+1:])
            return
        m, v = matrix.fullmatch(name), vec.fullmatch(name)
        if m or v:
            if args[0] is None or a[0] == -1:
                return
            fn = getattr(gl,'gl'+suffix)
            t = F if m else {'f':F, 'i':I, 'ui':U}[v[2]]
            if v and not v[3]:
                fn(a[0], *map(t,a[1:]))
                return
            width = int(m[1])*int(m[2] or m[1]) if m else int(v[1])
            i = 2 if m else 1
            data = a[i]
            start = a[i+1] if len(a)>i+1 else 0
            count = (a[i+2] if len(a)>i+2 else 0) or len(data)-start
            if count%width or start<0 or count<0 or start+count>len(data):
                raise ValueError(f'{name} invalid length {count}')
            values = (t*count)(*data[start:start+count])
            fn(a[0], count//width, *a[1:i], values)
            return
        if re.fullmatch(r'vertexAttrib[1-4]fv|clearBuffer(f|i|ui)v',name):
            t = F if name.endswith('fv') else U if name.endswith('uiv') else I
            v = a[-1]
            getattr(gl,'gl'+suffix)(*a[:-1],(t*max(4,len(v)))(*v))
            return
        raise NotImplementedError(name)

    def run(self, commands):
        start = time.monotonic()
        for i, command in enumerate(commands):
            try:
                self.call(*command)
                err = gl.glGetError()
                if err:
                    raise RuntimeError(f'GL error 0x{err:04x}')
            except Exception:
                print(f'command {i}: {str(command)[:380]}', file=sys.stderr, flush=True)
                raise
            if i and i%25000 == 0:
                print(f'{i}/{len(commands)} commands, {time.monotonic()-start:.2f}s', flush=True)
        gl.glFinish()
        print(f'{len(commands)} commands, {self.count["linkProgram"]} programs, '
              f'{sum(v for k,v in self.count.items() if k.startswith(("drawArrays","drawElements")))} draws, '
              f'{self.bytes/1048576:.1f} MiB inputs, {time.monotonic()-start:.2f}s', flush=True)

    def close(self):
        d, surface, ctx = self.egl
        egl.eglMakeCurrent(d, None, None, None)
        egl.eglDestroySurface(d, surface)
        egl.eglDestroyContext(d, ctx)
        egl.eglTerminate(d)


def test():
    vertex = """#version 300 es
    in vec2 xy;
    uniform mat2 rotate;
    void main(){gl_Position=vec4(rotate*xy,0.,1.);}
    """
    fragment = """#version 300 es
    precision highp float;
    uniform vec3 color;
    out vec4 pixel;
    void main(){pixel=vec4(color,1.);}
    """
    v,f,p,c,m = [{'ref':i} for i in range(1,6)]
    r = Replay(None, dict(width=128,height=128,locations=[[3,'xy',4]]))
    try:
        r.run([['createShader',[35633],1],['shaderSource',[v,vertex]],['compileShader',[v]],
               ['createShader',[35632],2],['shaderSource',[f,fragment]],['compileShader',[f]],
               ['createProgram',[],3],['attachShader',[p,v]],['attachShader',[p,f]],
               ['linkProgram',[p]],['useProgram',[p]],['getUniformLocation',[p,'color'],4],
               ['getUniformLocation',[p,'rotate'],5],['uniformMatrix2fv',[m,False,[1,0,0,1]]],
               ['uniform3fv',[c,[1,0,0]]],['clearColor',[0,0,1,1]],['clear',[16384]],
               ['vertexAttrib2fv',[4,[0,.5]]],['drawArrays',[0,0,1]]])
        gl.glEnable(0x0C11)
        gl.glScissor(0,0,128,64)
        gl.glClearColor(F(0),F(1),F(0),F(1))
        gl.glClear(16384)
        raw = r.pixels()
        assert len(raw)==65536 and raw[:4]==bytes([0,0,255,255]) and raw[-4:]==bytes([0,255,0,255])
        assert bytes([255,0,0,255]) in raw[:32768]
        print('PASS GLES3 shader link, attribute binding, uniform and top-down RGBA')
    finally:
        r.close()


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        test()
    else:
        folder = Path(sys.argv[1])
        data = json.loads((folder/'frame.json').read_bytes())
        replay = Replay(folder, data)
        try:
            replay.run(data['commands'])
            replay.save('frame')
        finally:
            replay.close()
