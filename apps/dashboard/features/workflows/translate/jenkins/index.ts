import { parseGroovy } from "../groovy";
import type { Options, Plan } from "../plan";
import { runPipeline } from "./pipeline";
import { Translator } from "./translator";

export const translateJenkins = (text: string, options: Options): Plan => runPipeline(new Translator(options), parseGroovy(text));
