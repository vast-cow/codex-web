import childProcess, { type SpawnOptions } from "node:child_process";
import Module from "node:module";
import path from "node:path";

const childProcessWithHiddenWindows = {
  ...childProcess,
  spawn(
    command: string,
    args?: string[] | SpawnOptions | null,
    options?: SpawnOptions,
  ) {
    const [argv, spawnOptions]: [string[], SpawnOptions | undefined] =
      Array.isArray(args) || args == null ? [args ?? [], options] : [[], args];

    return childProcess.spawn(command, argv, {
      ...spawnOptions,
      windowsHide: true,
    });
  },
};

export function installModuleAliasHook(): void {
  const moduleWithLoad = Module as typeof Module & {
    _load: (
      request: string,
      parent: NodeModule | undefined,
      isMain: boolean,
    ) => unknown;
  };
  const originalLoad = moduleWithLoad._load;

  moduleWithLoad._load = function moduleAliasLoad(
    request: string,
    parent: NodeModule | undefined,
    isMain: boolean,
  ): unknown {
    if (request === "node:child_process" || request === "child_process") {
      return childProcessWithHiddenWindows;
    }

    if (request === "electron") {
      return originalLoad.call(this, path.resolve(
        path.resolve(__dirname, "../.."),
        "src/server/electron/index.js",
      ), parent, isMain);
    }

    return originalLoad.call(this, request, parent, isMain);
  };
}
