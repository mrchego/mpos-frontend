// apollo-upload-client ships plain .mjs files with JSDoc and no .d.ts, so TypeScript needs this shim.
// Its options are HttpLink's options plus a few upload-specific ones.
declare module "apollo-upload-client/UploadHttpLink.mjs" {
  import { ApolloLink, HttpLink } from "@apollo/client";

  export default class UploadHttpLink extends ApolloLink {
    constructor(
      options?: HttpLink.Options & {
        isExtractableFile?: (value: unknown) => boolean;
        FormData?: typeof FormData;
        formDataAppendFile?: (formData: FormData, fileIndex: string, file: unknown) => void;
        includeUnusedVariables?: boolean;
      },
    );
  }
}