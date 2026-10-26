// AI assistance: written by Sander Sirge with Claude (Anthropic), then reviewed and tested by the
// developer. See README.md#ai-usage.
//
import { Component, computed, input } from '@angular/core';
import type { CredentialRequirement } from '../domain/credential-requirements';

/** Live list of credential rules with a progress bar counting the satisfied ones. */
@Component({
  selector: 'app-requirement-checklist',
  template: `
    <div
      class="progress"
      role="progressbar"
      aria-valuemin="0"
      [attr.aria-valuemax]="total()"
      [attr.aria-valuenow]="metCount()"
      [attr.aria-label]="label() + ' requirements met'"
      [class.partial]="metCount() > 0 && metCount() < total()"
      [class.complete]="metCount() === total()"
    >
      <div class="fill" [style.width.%]="(metCount() / total()) * 100"></div>
    </div>
    <ul [attr.id]="listId()">
      @for (item of items(); track item.id) {
        <li [class.met]="item.met">
          <span class="mark" aria-hidden="true">{{ item.met ? '✓' : '○' }}</span>
          {{ item.label }}
          <span class="visually-hidden">{{ item.met ? '(met)' : '(not met)' }}</span>
        </li>
      }
    </ul>
  `,
  styleUrl: './requirement-checklist.component.scss',
})
export class RequirementChecklist {
  /** Rules to display, in order. */
  readonly requirements = input.required<readonly CredentialRequirement[]>();
  /** Current field value the rules are checked against. */
  readonly value = input<string>('');
  /** Field name used in the progress bar's accessible label. */
  readonly label = input.required<string>();
  /** Id of the list, referenced by the field's `aria-describedby`. */
  readonly listId = input.required<string>();

  /** Each rule paired with whether the current value satisfies it. */
  protected readonly items = computed(() =>
    this.requirements().map((requirement) => ({
      id: requirement.id,
      label: requirement.label,
      met: requirement.test(this.value()),
    })),
  );
  /** Number of rules in total. */
  protected readonly total = computed(() => this.items().length);
  /** Number of rules the current value satisfies. */
  protected readonly metCount = computed(() => this.items().filter((item) => item.met).length);
}
