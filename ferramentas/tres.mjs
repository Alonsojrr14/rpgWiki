// O que os mapas em 3D usam da Three.js 0.188 (licença MIT). Para refazer assets/tres/tres.js, numa pasta com three e esbuild instalados:
//   npx esbuild CAMINHO/ferramentas/tres.mjs --bundle --minify --format=iife --global-name=TRES --target=safari15 --legal-comments=inline --outfile=CAMINHO/assets/tres/tres.js
export {
    AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Camera, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DataArrayTexture, DataTexture, DirectionalLight, DoubleSide,
    CircleGeometry, DynamicDrawUsage, Euler, ExtrudeGeometry, Float32BufferAttribute, Fog, FrontSide, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, InstancedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Line3, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, MirroredRepeatWrapping, MOUSE, NoColorSpace, Object3D,
    ACESFilmicToneMapping, DepthTexture, HalfFloatType, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Points, PointsMaterial, Quaternion, Raycaster, RepeatWrapping, RGBAFormat, RingGeometry, Scene, ShaderMaterial, Shape, Sphere, SphereGeometry, Sprite,
    SpriteMaterial, SRGBColorSpace, Texture, TextureLoader, TorusGeometry, TOUCH, TubeGeometry, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget
} from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
