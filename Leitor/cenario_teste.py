# Synthetic data for the offline reader tests only.
import lzma
import struct
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(sys.argv[1])
def le(fmt, *v):
    return struct.pack('<' + fmt, *v)

def be(fmt, *v):
    return struct.pack('>' + fmt, *v)

def aligned(data):
    return data + b'\0' * (-len(data) % 4)

def string(value):
    return aligned(le('I', len(value)) + value)


def make_mesh(compressed=False):
    def vector(n=0, data=b'', is_float=False):
        b = le('I', n) + (le('ff', 2, -1) if is_float else b'')
        return aligned(b + le('I', len(data)) + data) + le('Bxxx', 8 if n else 0)
    name = string(b'PackedSlope' if compressed else b'TestSlope')
    sub = le('7I', 1,0,6,0,0,0,4) + le('6f',0,.5,0,1,.5,1)
    mesh = name + sub + bytes(28) + le('BBBBI',int(compressed),1,1,1,0)
    ids = (0,2,1,1,2,3)
    if not compressed:
        mesh += le('I6H',12,*ids)
        mesh += le('IIBBBBI',4,1,0,0,0,3,48)
        mesh += le('12f',-1,0,-1,1,0,-1,-1,0,1,1,1,1)
        mesh += vector(is_float=True)
    else:
        mesh += bytes(16)
        mesh += vector(12,bytes([0,127,0,255,127,0,0,127,255,255,255,255]),True)
    for f in [1,1,1,0,0,0,1,0]:
        mesh += vector(is_float=f)
    mesh += vector(6,bytes(ids)) if compressed else vector()
    return mesh + bytes(4+24+4+8+8+12)

def serialized():
    texture = (string(b'TestCard') + bytes(8) + le('5I', 2, 2, 16, 4, 1)
               + bytes(48) + le('I', 16) + bytes.fromhex('0000ffff ffffffff ff0000ff 00ff00ff'))
    obj = le('II', 0, 0) + string(b'Example')
    trs = le('Iq10fIIq', 0, 1, 0, 0, 0, 1, 12.5, 6.25, -2, 1, 1, 1, 0, 0, 0)
    mesh = make_mesh()
    payloads = [(1, obj), (4, trs), (43, mesh), (28, texture)]
    payloads += [(43,make_mesh(True)),(43,string(b'BrokenMesh'))]
    hdr = b'2018.4.8f1\0' + le('IBI', 13, 1, len(payloads))
    for cls, _ in payloads:
        hdr += le('IBh', cls, 0, -1) + bytes(16) + le('II', 1, 0) + bytes(24)
    hdr = aligned(hdr + le('I', len(payloads)))
    body = b''
    for i, (_, data) in enumerate(payloads):
        hdr += le('qIII', i + 1, len(body), len(data), i)
        body += aligned(data)
    hdr += bytes(9)
    start = (len(hdr) + 20 + 15) // 16 * 16
    return be('4I',len(hdr),start+len(body),17,start) + bytes(4) + hdr + bytes(start-len(hdr)-20) + body

def pack(buf, method):
    if not method:
        return buf
    if method == 1:
        opts = [{'id':lzma.FILTER_LZMA1, 'dict_size':1<<20, 'lc':3, 'lp':0, 'pb':2}]
        return b'\x5d' + le('I',1<<20) + lzma.compress(buf,format=lzma.FORMAT_RAW,filters=opts)
    if len(buf) < 15:
        return bytes([len(buf)<<4]) + buf
    q, r = divmod(len(buf)-15,255)
    return b'\xf0' + b'\xff'*q + bytes([r]) + buf

def bundle(method=2, at_end=False):
    data = serialized()
    payload = pack(data,method)
    index = (bytes(16) + be('IIIH',1,len(data),len(payload),method)
             + be('IQQI',1,0,len(data),4) + b'demo\0')
    raw = pack(index,method)
    prefix = b'UnityFS\0' + be('I',6) + b'5.x.x\0' + b'2018.4.8f1\0'
    size = len(prefix)+20+len(raw)+len(payload)
    header = prefix + be('QIII',size,len(raw),len(index),64+method+128*at_end)
    return header + (payload+raw if at_end else raw+payload)

with ZipFile(root/'stage.obb','w') as archive:
    archive.writestr('assets/atlas/worldmap',bundle(1))
    archive.writestr('assets/terrain/terrain_x1_z2',bundle(2,True),compress_type=ZIP_DEFLATED)
    archive.writestr('assets/terrain/terrain_x2_z2',bundle(0))
    archive.writestr('assets/buildingindoors/x1_z2_room',b'unknown data'+b'private contents')
    archive.writestr('assets/chunk.wld',b'UnityFS\0bad')
    archive.writestr('assets/sceneobject/vehicles/item',b'example')
    archive.writestr('assets/sceneobject/outdoors/single/asset',b'example')
    archive.writestr('assets/source.mp4',b'invalid content')
    archive.writestr('assets/bin/Data/level8',serialized())
    archive.writestr('assets/illumination/terrain_x1_z3_final',b'ilum')
    archive.writestr('assets/ui/<script>.txt',b'test')
    archive.writestr('assets/ground/broken',b'wrong-crc')
path=root/'stage.obb'
path.write_bytes(path.read_bytes().replace(b'wrong-crc',b'bad___crc'))
with ZipFile(root/'stage.xapk','w') as archive:
    archive.write(path,'stage.obb')
    archive.write(root/'demo.apk','demo.apk')
    archive.writestr('manifest.json', '{"name":"Test scene","version_name":"2.4.7"}')
