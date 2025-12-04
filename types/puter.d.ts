// TypeScript declarations for Puter.js
// https://docs.puter.com/

declare global {
    interface Window {
        puter: PuterAPI;
    }

    const puter: PuterAPI;
}

export interface PuterAPI {
    // AI Services
    ai: {
        chat(
            prompt: string,
            options?: {
                model?: string;
                stream?: boolean;
                temperature?: number;
                max_tokens?: number;
            }
        ): Promise<string>;

        chat(
            prompt: string,
            image: string | Blob,
            options?: {
                model?: string;
                stream?: boolean;
                temperature?: number;
                max_tokens?: number;
            }
        ): Promise<string>;

        txt2img(
            prompt: string,
            testMode?: boolean,
            options?: {
                model?: string;
                width?: number;
                height?: number;
                quality?: string;
            }
        ): Promise<HTMLImageElement>;

        img2txt(image: string | Blob): Promise<string>;

        txt2speech(text: string, options?: { voice?: string }): Promise<Blob>;

        speech2txt(audio: Blob, options?: { language?: string }): Promise<string>;

        listModels(): Promise<AIModel[]>;
    };

    // File System
    fs: {
        write(path: string, content: string | Blob): Promise<PuterFile>;
        read(path: string): Promise<Blob>;
        delete(path: string): Promise<void>;
        list(path?: string): Promise<PuterFile[]>;
    };

    // Key-Value Store
    kv: {
        get(key: string): Promise<any>;
        set(key: string, value: any): Promise<void>;
        delete(key: string): Promise<void>;
        list(): Promise<string[]>;
    };

    // Authentication
    auth: {
        signIn(): Promise<PuterUser>;
        signOut(): Promise<void>;
        getUser(): Promise<PuterUser | null>;
    };

    // Utilities
    print(message: string): void;
    randName(): string;
}

export interface AIModel {
    id: string;
    name: string;
    provider: string;
    cost?: {
        input: number;
        output: number;
    };
}

export interface PuterFile {
    path: string;
    name: string;
    size: number;
    modified: Date;
    is_dir: boolean;
}

export interface PuterUser {
    username: string;
    email?: string;
    uuid: string;
}

export { };
