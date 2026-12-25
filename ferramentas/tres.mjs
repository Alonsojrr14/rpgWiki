// O que o mapa em 3D usa da Three.js 0.188 (licença MIT). Para refazer assets/tres/tres.js, numa pasta com three e esbuild instalados:
//   npx esbuild CAMINHO/ferramentas/tres.mjs --bundle --minify --format=iife --global-name=TRES --target=safari15 --legal-comments=inline --outfile=CAMINHO/assets/tres/tres.js
export {
    AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide,
    DynamicDrawUsage, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, InstancedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MOUSE,
    ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Quaternion, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Sprite,
    SpriteMaterial, SRGBColorSpace, Texture, TOUCH, UnsignedByteType, Vector2, Vector3, Vector4, WebGLRenderer
} from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
