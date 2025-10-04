import { Module, forwardRef } from '@nestjs/common';
import { MailService } from './mail.service';
import { AuthModule } from '../auth.module'; 

@Module({
  imports: [forwardRef(() => AuthModule)], 
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
