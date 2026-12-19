import LumenIcons
import LumenUI
import SwiftUI

private struct WorkspaceRecord: Identifiable {
    let id: Int
    var name: String
    var note = ""
}

/// App-owned split navigation keeps list virtualization outside surrounding page scroll views.
struct PlaygroundWorkspaceView: View {
    let onBack: () -> Void
    @State private var records = (1...200).map { WorkspaceRecord(id: $0, name: String(format: "Lumen %03d", $0)) }
    @State private var query = ""
    @State private var selection: Int?
    @State private var editing = false
    @State private var draftName = ""
    @State private var draftNote = ""
    @State private var saved = false
    @State private var spanish = false
    @State private var state = "success"
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme
    @FocusState private var nameFocused: Bool

    private func copy(_ english: String, _ spanish: String) -> LocalizedStringKey {
        LocalizedStringKey(self.spanish ? spanish : english)
    }

    private var selectedRecord: WorkspaceRecord? { records.first { $0.id == selection } }
    private var visibleRecords: [WorkspaceRecord] {
        guard state == "success" else { return [] }
        return records.filter { query.isEmpty || $0.name.localizedCaseInsensitiveContains(query) }
    }

    private var chartLabels: LumenChartLabels {
        guard spanish else { return .english }
        return LumenChartLabels(
            empty: "No hay datos disponibles.",
            notAvailable: "No disponible",
            size: "Tamaño",
            viewData: "Ver datos del gráfico",
            formatSummary: { _ in "Actividad semanal, cinco valores." }
        )
    }

    private var chartSeries: [LumenChartSeries] {
        let data: [LumenChartDatum] = [3, 7, 4, 8, 5].enumerated().map { index, value in
            LumenChartDatum(id: String(index), x: .category(String(index + 1)), y: Double(value))
        }
        return [LumenChartSeries(id: "activity", label: spanish ? "Cambios" : "Changes", data: data)]
    }

    var body: some View {
        NavigationSplitView {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                LumenButton(copy("Back to examples", "Volver a ejemplos"), intent: .quiet, action: onBack)
                PlaygroundLanguageControl(spanish: $spanish)
                LumenSearchField(spanish ? "Buscar registros" : "Search records", text: $query,
                                 clearLabel: spanish ? "Borrar búsqueda" : "Clear search")
                LumenSegmentedControl(spanish ? "Estado de los registros" : "Record state", selection: $state, options: [
                    LumenSelectionOption(spanish ? "Listo" : "Ready", value: "success"),
                    LumenSelectionOption(spanish ? "Cargando" : "Loading", value: "loading"),
                    LumenSelectionOption(spanish ? "Vacío" : "Empty", value: "empty"),
                    LumenSelectionOption("Error", value: "error")
                ])
                if visibleRecords.isEmpty {
                    placeholder
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                } else {
                    List(visibleRecords, selection: $selection) { record in
                        NavigationLink(value: record.id) {
                            // Preserve the native selected-row foreground, including inactive windows.
                            Text(LocalizedStringKey(record.name))
                                .font(theme.textStyles.body)
                        }
                        .tag(record.id)
                    }
                    // The rows keep native selection; the canvas replaces the system list background.
                    .scrollContentBackground(.hidden)
                    .accessibilityIdentifier("workspace-records")
                }
            }
            .padding(LumenSpacing.md)
            .background(theme.colors.canvas.ignoresSafeArea())
            .navigationTitle(spanish ? "Registros" : "Records")
            .navigationSplitViewColumnWidth(min: 220, ideal: 260, max: 320)
        } detail: {
            ScrollView {
                if let record = selectedRecord {
                    VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                        LumenText(LocalizedStringKey(record.name), variant: .title)
                        if saved { LumenText(copy("Changes saved locally", "Cambios guardados localmente"), tone: .success) }
                        LumenButton(copy("Edit record", "Editar registro")) {
                            draftName = record.name
                            draftNote = record.note
                            saved = false
                            editing = true
                        }
                        LumenText(LocalizedStringKey(record.note))
                        if state == "success" {
                            LumenBarChart(
                                label: spanish ? "Actividad semanal" : "Weekly activity",
                                series: chartSeries,
                                labels: chartLabels
                            )
                        } else { placeholder }
                    }
                    .padding(LumenSpacing.lg)
                } else {
                    LumenText(copy("Select a record", "Selecciona un registro"))
                        .padding(LumenSpacing.lg)
                }
            }
            .background(theme.colors.canvas.ignoresSafeArea())
        }
        .navigationSplitViewStyle(.balanced)
        .lumenSheet(isPresented: $editing, title: copy("Edit record", "Editar registro"), dismissible: false) {
            LumenButtonGroup(orientation: dynamicTypeSize.isAccessibilitySize ? .vertical : .horizontal) {
                LumenButton(copy("Cancel", "Cancelar"), intent: .quiet) { editing = false }
                LumenButton(copy("Save", "Guardar"), disabled: draftName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty) { save() }
            }
        } content: {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                LumenTextField(spanish ? "Nombre" : "Name", text: $draftName)
                    .focused($nameFocused)
                LumenTextarea(copy("Notes", "Notas"), text: $draftNote)
            }
            .task { nameFocused = true }
        }
    }

    @ViewBuilder
    private var placeholder: some View {
        switch state {
        case "loading": LumenSpinner(copy("Loading", "Cargando"))
        case "error":
            LumenErrorState(copy("Records could not load", "No se pudieron cargar los registros"), layout: .compact) {
                LumenButton(copy("Retry", "Reintentar"), intent: .secondary) { state = "success" }
            }
        default:
            LumenEmptyState(copy("No records found", "No se encontraron registros"), icon: .searchX, layout: .compact)
        }
    }

    private func save() {
        guard let index = records.firstIndex(where: { $0.id == selection }) else { return }
        let name = draftName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !name.isEmpty else { return }
        records[index].name = name
        records[index].note = draftNote
        editing = false
        saved = true
    }
}
