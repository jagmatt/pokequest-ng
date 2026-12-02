import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { PokemonComponent } from './pages/pokemon/pokemon.component';
import { PokemonDetailComponent } from './pages/pokemon/pokemon-detail/pokemon-detail.component';
import { PokemonFormComponent } from './pages/pokemon/pokemon-form/pokemon-form.component';
import { QuestsComponent } from './pages/quests/quests.component';
import { QuestDetailComponent } from './pages/quests/quest-detail/quest-detail.component';
import { QuestFormComponent } from './pages/quests/quest-form/quest-form.component';

const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        component: DashboardComponent,
        data: { title: 'Dashboard' },
      },
      {
        path: 'pokemon',
        component: PokemonComponent,
        data: { title: 'Mes Pokémon' },
      },
      {
        path: 'pokemon/new',
        component: PokemonFormComponent,
        data: { title: 'Ajouter un Pokémon' },
      },
      {
        path: 'pokemon/:id/edit',
        component: PokemonFormComponent,
        data: { title: 'Modifier un Pokémon' },
      },
      {
        path: 'pokemon/:id',
        component: PokemonDetailComponent,
        data: { title: 'Fiche Pokémon' },
      },
      {
        path: 'quests',
        component: QuestsComponent,
        data: { title: 'Mes Quêtes' },
      },
      {
        path: 'quests/new',
        component: QuestFormComponent,
        data: { title: 'Ajouter une quête' },
      },
      {
        path: 'quests/:id/edit',
        component: QuestFormComponent,
        data: { title: 'Modifier une quête' },
      },
      {
        path: 'quests/:id',
        component: QuestDetailComponent,
        data: { title: 'Détail quête' },
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
