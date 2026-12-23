import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private readonly client: SupabaseClient;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>('SUPABASE_URL') || '';
    const serviceRoleKey = this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY') || '';

    this.client = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    this.logger.log('Supabase client initialized successfully');
  }

  
  getClient(): SupabaseClient {
    return this.client;
  }

  
  async getUserFromToken(token: string) {
    const { data: { user }, error } = await this.client.auth.getUser(token);
    if (error || !user) {
      return null;
    }
    return user;
  }

  /** Stores a file in a private bucket, creating the bucket the first time. Read it back with `createDownloadUrl`. */
  async uploadPrivateFile(bucket: string, filePath: string, content: Buffer, contentType: string): Promise<void> {
    const upload = () => this.client.storage.from(bucket).upload(filePath, content, { contentType, upsert: true });

    let { error } = await upload();
    if (error?.message.toLowerCase().includes('bucket not found')) {
      await this.client.storage.createBucket(bucket, { public: false });
      ({ error } = await upload());
    }
    if (error) {
      throw new Error(`Could not store ${bucket}/${filePath}: ${error.message}`);
    }
  }

  async createDownloadUrl(bucket: string, filePath: string, expiresInSeconds: number): Promise<string> {
    const { data, error } = await this.client.storage.from(bucket).createSignedUrl(filePath, expiresInSeconds);
    if (error) {
      throw new Error(`Could not create a download link for ${bucket}/${filePath}: ${error.message}`);
    }
    return data.signedUrl;
  }
}
