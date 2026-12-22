"""Mirror a source MC offer gesture in its own rest pose. No actor mesh is changed.
Run with Python, numpy and scipy. Arguments: source offer.glb and output GLB.
"""
from pathlib import Path
import json
import struct
import sys

import numpy as np
from scipy.spatial.transform import Rotation

raw = bytearray(Path(sys.argv[1]).read_bytes())
size, = struct.unpack_from('<I',raw,12)
g = json.loads(raw[20:20+size])
start = 28 + size
nodes = g['nodes']
by_name = {n['name']: i for i,n in enumerate(nodes)}
parent = {c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
world = {-1:np.eye(3)}
other = {}
for i,n in enumerate(nodes):
    name = n['name']
    paired = {'l_':'r_', 'r_':'l_'}.get(name[:2],name[:2]) + name[2:]
    other[i] = by_name.get(paired,i)
    world[i] = world[parent.get(i,-1)] @ Rotation.from_quat(n['rotation']).as_matrix()

# Map each target joint's local axes into its opposite's joint space.
mirror = np.diag([-1.,1.,1.])
basis = {i: world[j].T @ mirror @ world[i] for i,j in other.items()}
basis[-1] = mirror
animation, = g['animations']
rotation = {}
for ch in animation['channels']:
    target = ch['target']
    acc = g['accessors'][animation['samplers'][ch['sampler']]['output']]
    view = g['bufferViews'][acc['bufferView']]
    assert 'byteStride' not in view and acc['componentType']==5126 and 'min' not in acc
    count = 4 if acc['type']=='VEC4' else 3
    data = np.ndarray((acc['count'],count),'<f4',raw,start+view.get('byteOffset',0)+acc.get('byteOffset',0))
    if target['path']=='translation':
        assert nodes[target['node']]['name']=='root'
        data[:,0]*=-1
    else:
        assert target['path']=='rotation'
        rotation[target['node']] = data
src = {i:Rotation.from_quat(q).as_matrix() for i,q in rotation.items()}
for i,output in rotation.items():
    key = other[i]
    q = Rotation.from_matrix(basis[parent.get(i,-1)].T @ src[key] @ basis[i]).as_quat()
    assert len(q)==len(output)
    for j in range(1,len(q)):
        if q[j-1] @ q[j] < 0:
            q[j]*=-1
    output[:] = q
Path(sys.argv[2]).write_bytes(raw)
