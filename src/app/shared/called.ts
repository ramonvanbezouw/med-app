import { Pipe, PipeTransform } from '@angular/core';
import { Med, callName } from '../core/models';

/** The name a medicine goes by on the screen. */
@Pipe({ name: 'called' })
export class Called implements PipeTransform {
  transform(med: Pick<Med, 'name' | 'nickname'>): string {
    return callName(med);
  }
}
