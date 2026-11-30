// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "Traigo",
    platforms: [
        .iOS(.v17),
    ],
    products: [
        .library(
            name: "Traigo",
            targets: ["Traigo"]
        ),
    ],
    targets: [
        .target(
            name: "Traigo"
        ),
    ]
)
