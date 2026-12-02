import { Component } from '@angular/core';

@Component({
  selector: 'app-quests',
  templateUrl: './quests.component.html',
  styleUrls: ['./quests.component.scss'],
})


export class QuestsComponent {
  status: string = 'loading';
  totalCount: number = 0;
}
