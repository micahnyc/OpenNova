// Mirrors placed base modules into OpenSpace's scene graph. Until GameEngine provides
// entities, each module is a scene graph node placed with GlobeTranslation and stood
// upright with GlobeRotation (whose +y is the surface normal, glTF's up). Module types
// with a model show it, scaled by the game's exaggeration factor; others show a label.


import type { ModuleType, PlacedModule } from '@freelunarbase/shared';
import { type EngineConnection, findModel, firstReturn } from '@common/backend';

// Distinct from every other node (the shared solar system uses "Kepler_"), because
// resync removes everything with this prefix.
const NodePrefix = 'LunarBase_';

// Removes our base module nodes. removeSceneGraphNodesFromRegex takes a wildcard
// pattern, not a regex, and fails when nothing matches, so match the prefix here.
const RemoveOurNodesScript = `
for _, id in ipairs(openspace.sceneGraphNodes()) do
  if string.sub(id, 1, ${NodePrefix.length}) == "${NodePrefix}" then
    openspace.removeSceneGraphNode(id)
  end
end`;
const Globe = 'Moon';

function nodeId(module: PlacedModule): string {
  return `${NodePrefix}${module.id.replace(/[^A-Za-z0-9_]/g, '_')}`;
}

export class SceneMirror {
  /** Whether the scene has the globe to place modules on; checked on each resync. */
  private globeAvailable = false;

  constructor(
    private readonly engine: EngineConnection,
    private readonly options: { modelRoots: string[]; modelScale: number },
  ) {}

  /**
   * Removes every node we own, then adds one per module. Used after (re)connecting.
   * Returns false when the globe isn't in the scene yet, for example while assets are
   * still downloading; the caller retries.
   */
  async resync(modules: PlacedModule[], catalog: Map<string, ModuleType>): Promise<boolean> {
    const hasGlobe = await this.engine.call(
      'openspace.hasSceneGraphNode', [Globe], { returnValue: true },
    );
    this.globeAvailable = firstReturn(hasGlobe) === true;
    if (!this.globeAvailable) return false;
    this.engine.runScript(RemoveOurNodesScript);
    for (const m of modules) await this.add(m, catalog.get(m.type));
    return true;
  }

  async add(module: PlacedModule, type: ModuleType | undefined): Promise<void> {
    if (!this.globeAvailable) return;
    const name = type?.name ?? module.type;
    const position = {
      Translation: {
        Type: 'GlobeTranslation',
        Latitude: module.lat,
        Longitude: module.lon,
        Altitude: type?.model ? 0 : 10,
        UseHeightmap: true,
      },
      Rotation: {
        Type: 'GlobeRotation',
        Latitude: module.lat,
        Longitude: module.lon,
        UseHeightmap: true,
      },
    };
    const file = type?.model && findModel(this.options.modelRoots, type.model);
    if (type?.model && !file) {
      console.warn(`Model ${type.model} not found in ${this.options.modelRoots.join(' or ')}`);
    }
    const renderable = file
      ? {
          Type: 'RenderableModel',
          GeometryFile: file,
          ModelScale: this.options.modelScale,
          LightSources: [{
            Type: 'SceneGraphLightSource',
            Identifier: 'Sun',
            Node: 'Sun',
            Intensity: 1.0,
          }],
        }
      : {
          Type: 'RenderableLabel',
          Text: name,
          FontSize: 50,
          Size: 5,
          MinMaxSize: [1, 60],
          BlendMode: 'Additive',
          OrientationOption: 'Camera View Direction',
        };
    await this.engine.call('openspace.addSceneGraphNode', [{
      Identifier: nodeId(module),
      Parent: Globe,
      Transform: position,
      Renderable: renderable,
      GUI: { Name: name, Path: '/Lunar Base' },
    }]);
  }

  async remove(module: PlacedModule): Promise<void> {
    if (!this.globeAvailable) return;
    await this.engine.call('openspace.removeSceneGraphNode', [nodeId(module)]);
  }
}
