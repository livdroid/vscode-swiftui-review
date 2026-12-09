import SwiftUI

struct ReadingSettings: View {
    @State private var bookmarks = [
        Bookmark(title: "Reading list"),
        Bookmark(title: "Recently saved")
    ]
    @State private var nextNumber = 1

    private var summary: String {
        switch bookmarks.count {
        case 0:
            return "Your list is empty."
        case 1:
            return "One bookmark saved."
        default:
            return "\(bookmarks.count) bookmarks saved."
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Reader settings")
                    .font(.title)

                Text("Library")
                    .font(.system(size: 12))
                    .foregroundStyle(
                        Color(.sRGB, red: 0.6, green: 0.6, blue: 0.6, opacity: 1)
                    )
                    .padding(.leading, 16)

                Text("Bookmarks")
                    .font(.headline)
                    .padding(.leading, 5)

                HStack {
                    Text("Saved for later")
                    Spacer()
                    Text("\(bookmarks.count) items")
                }
                .frame(width: 440)
                .padding(.vertical, 8)

                ForEach(bookmarks) { bookmark in
                    BookmarkRow(bookmark: bookmark)
                }

                Button("Add bookmark") {
                    let bookmark = Bookmark(title: "Note \(nextNumber)")
                    bookmarks.insert(bookmark, at: 0)
                    nextNumber += 1
                }

                Divider()

                Text(summary)
                    .font(.footnote)
                    .accessibilityLabel("Library status: \(summary)")
            }
            .padding(.horizontal, 16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.white)
        }
    }
}

private struct Bookmark: Identifiable {
    let title: String

    var id: UUID {
        UUID()
    }
}

private struct BookmarkRow: View {
    let bookmark: Bookmark
    @State private var isExpanded = false

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Button {
                isExpanded.toggle()
            } label: {
                HStack {
                    Text(bookmark.title)
                    Spacer()
                    Image(systemName: isExpanded ? "chevron.up" : "chevron.down")
                }
            }

            if isExpanded {
                Text("Available for offline reading.")
                    .font(.subheadline)
            }
        }
        .padding(.vertical, 4)
    }
}
