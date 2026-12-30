"""Use the same GLES driver for shader reflection and for rendering."""
from mesa import *
from contextlib import redirect_stdout
with redirect_stdout(sys.stderr):
    r = Replay(None,dict(width=8,height=8))
try:
    for i,src in enumerate(json.load(sys.stdin)):
        r.call('createShader', [35633-i], i+1)
        r.call('shaderSource',[{'ref':i+1},src])
        r.call('compileShader',[{'ref':i+1}])
    r.call('createProgram',[],3)
    pg={'ref':3}
    for i in [1,2]: r.call('attachShader',[pg,{'ref':i}])
    r.call('linkProgram',[pg])
    program=r.ids[3]
    def names(token,fn):
        count=I()
        gl.glGetProgramiv(program,token,ref(count))
        for i in range(count.value):
            buf=C.create_string_buffer(2048)
            size=I()
            kind=U()
            fn(program,i,2048,None,ref(size),ref(kind),buf)
            name=buf.value.decode()
            yield dict(name=name,size=size.value,type=kind.value,location=gl.glGetAttribLocation(program,buf.value) if token==35721 else None)
    print(json.dumps(dict(attrs=list(names(35721,gl.glGetActiveAttrib)),uniforms=list(names(35718,gl.glGetActiveUniform)))))
finally:
    r.close()
